import { listeningModes } from './types';
import { hasAnyRequestTerm, namesOnlyAbsences } from './textMatch';
import routerRules from './routerRules.json';
import type {
  ClaimPermissions,
  CommandName,
  EvidenceLevel,
  ListeningMode,
  ListeningRequest,
  ModeChainItem,
  RouteConfidence,
  RouterOutput,
  RoutingPlan,
} from './types';

type RouteRole = Pick<RouterOutput, 'primary_mode' | 'secondary_mode' | 'corrective_mode'>;

interface RouteScore {
  mode: ListeningMode;
  score: number;
  reasons: string[];
}

interface RouteRule {
  mode: ListeningMode;
  weight: number;
  reason: string;
  commands?: CommandName[];
  inputTypes?: ListeningRequest['inputType'][];
  terms?: string[];
  // only_negations: the text negates everything it names ("no speech, music or event").
  when?: 'only_negations';
}

// The rules are data shared with akouo_contract.router (packaged as data/router-rules.json).
const routeRules: RouteRule[] = routerRules.rules as RouteRule[];

const correctiveModes: ListeningMode[] = routerRules.corrective_modes as ListeningMode[];

// Every term any rule listens for: what a text must still name, once its negations are dropped,
// for it to say something.
const everyTerm: string[] = routeRules.flatMap((rule) => rule.terms ?? []);

export function createRouteDraft(request: ListeningRequest): RouterOutput {
  const scores = scoreRoutes(request);
  const route = routeForScores(scores);
  const availableEvidence = availableEvidenceForInput(request);

  return {
    object_listened_to: request.objectName || 'unnamed sonic object',
    input_type: request.inputType,
    user_intent: request.command ? `User selected ${request.command}` : 'Auto-route listening request',
    available_evidence: availableEvidence,
    unavailable_evidence: unavailableEvidenceForInput(request),
    primary_mode: route.primary_mode,
    secondary_mode: route.secondary_mode,
    corrective_mode: route.corrective_mode,
    route_reasoning: routeReasoning(scores, route),
    risks: risksForRoute(route, request),
    must_not_assume: mustNotAssume(request, route),
    recommended_command: request.command ?? inferRecommendedCommand(scores, request),
    recommended_next_mode: route.secondary_mode,
  };
}

// Expanded handoff plan (schemas/routing-plan.schema.json): evidence level,
// claim permissions derived via the router skill's Evidence Ladder, weighted
// mode chain, stop conditions, and agent handoff notes.
export function createRoutingPlan(request: ListeningRequest): RoutingPlan {
  const scores = scoreRoutes(request);
  const route = routeForScores(scores);
  const confidence = routeConfidenceForScores(scores, request);
  const evidenceLevel = evidenceLevelForRequest(request);
  const recommendedCommand = request.command && request.command !== '/route'
    ? request.command
    : inferRecommendedCommand(scores, request);

  return {
    object_listened_to: request.objectName.trim() || request.audioInspection?.fileName || 'unnamed sonic object',
    input_type: request.inputType,
    route_confidence: confidence,
    evidence_level: evidenceLevel,
    mode_chain: modeChainForRoute(route, scores),
    claim_permissions: permissionsForEvidence(evidenceLevel, request),
    agent_handoff: {
      summary: `Route the object through ${route.primary_mode} (primary) and ${route.secondary_mode} (secondary), with ${route.corrective_mode} as corrective; evidence level is ${evidenceLevel} and route confidence is ${confidence}.`,
      required_inputs: unavailableEvidenceForInput(request),
      forbidden_assumptions: mustNotAssume(request, route),
      recommended_command: recommendedCommand,
    },
    stop_conditions: stopConditionsForPlan(request, route, confidence),
  };
}

function routeConfidenceForScores(scores: RouteScore[], request: ListeningRequest): RouteConfidence {
  const hasInput = Boolean(request.prompt?.trim() || request.audioInspection || request.objectName.trim());
  if (!hasInput) return 'undetermined';

  const top = scores[0]?.score ?? 0;
  const second = scores[1]?.score ?? 0;

  if (top <= 0) return 'low';
  if (top >= 6 && top >= second + 4) return 'high';
  if (top >= second + 2) return 'medium';
  return 'low';
}

function evidenceLevelForRequest(request: ListeningRequest): EvidenceLevel {
  const hasPrompt = Boolean(request.prompt?.trim());
  const inspection = request.audioInspection;

  if (inspection && hasPrompt) return 'mixed';
  if (inspection) {
    const features = inspection.features;
    const hasMeasurements = Boolean(
      features && (features.integratedLufs !== null || features.spectralCentroidHz !== null || features.rmsDbfs !== null),
    );
    if (hasMeasurements) return 'measured_signal';
    return inspection.durationSeconds !== null ? 'decoded_audio_metadata' : 'metadata_only';
  }
  if (request.inputType === 'transcript') return 'transcript_or_caption';
  if (request.inputType === 'field_note' || request.inputType === 'archive_note' || request.inputType === 'dataset_description') return 'contextual_note';
  if (request.inputType === 'metadata') return 'metadata_only';
  if (hasPrompt) return 'prompt_only';
  return 'none';
}

// Mirrors the Evidence Ladder table in skills/akouo-router/SKILL.md.
function permissionsForEvidence(level: EvidenceLevel, request: ListeningRequest): ClaimPermissions {
  const speculationRequested = request.command === '/fiction'
    || hasAny(request, ['fiction', 'myth', 'ritual', 'dream', 'worldbuilding', 'speculative', 'imaginary']);

  const base: ClaimPermissions = {
    heard_allowed: false,
    measured_allowed: false,
    inferred_allowed: false,
    interpreted_allowed: false,
    speculative_allowed: speculationRequested,
    must_include_undetermined: true,
  };

  switch (level) {
    case 'none':
      return base;
    case 'prompt_only':
    case 'transcript_or_caption':
    case 'contextual_note':
      return { ...base, inferred_allowed: true, interpreted_allowed: true };
    case 'metadata_only':
      return { ...base, measured_allowed: true, inferred_allowed: true, interpreted_allowed: true };
    case 'decoded_audio_metadata':
    case 'measured_signal':
      return { ...base, measured_allowed: true, inferred_allowed: true, interpreted_allowed: true };
    case 'mixed':
      return {
        ...base,
        measured_allowed: Boolean(request.audioInspection),
        inferred_allowed: true,
        interpreted_allowed: true,
      };
  }
}

function modeChainForRoute(route: RouteRole, scores: RouteScore[]): ModeChainItem[] {
  const roles: Array<[ListeningMode, ModeChainItem['role']]> = [
    [route.primary_mode, 'primary'],
    [route.secondary_mode, 'secondary'],
    [route.corrective_mode, 'corrective'],
  ];

  return roles.map(([mode, role]) => ({
    mode,
    role,
    reason: scores.find((score) => score.mode === mode)?.reasons[0] ?? 'Selected as a balancing listening mode.',
  }));
}

function stopConditionsForPlan(request: ListeningRequest, route: RouteRole, confidence: RouteConfidence): string[] {
  const chain = [route.primary_mode, route.secondary_mode, route.corrective_mode];
  const stops = ['Stop if the named evidence cannot be accessed; never substitute imagined evidence.'];

  if (!request.audioInspection) {
    stops.push('Stop before any measured claim until audio, metadata, or measured signal data is supplied.');
  }

  if (chain.includes('forensic-archival-listening') || hasAny(request, ['testimony', 'evidence', 'surveillance', 'protest', 'legal', 'custody'])) {
    stops.push('Stop before identity, location, or event-sequence claims without corroborating context.');
  }

  if (chain.includes('voice-speech-listening')) {
    stops.push('Stop before identity, emotion, or consent claims based on voice alone.');
  }

  if (chain.includes('memory-lineage-listening')) {
    stops.push('Stop before memory or lineage claims until a sound-memory store and its query scope are supplied.');
  }

  if (chain.includes('sovereign-listening')) {
    stops.push('Stop before capture, revelation, retention, or action until the adopted covenant and the host-owned enforcement gates are identified.');
  }

  if (chain.includes('corpus-listening')) {
    stops.push('Stop before naming training, fine-tuning, retrieval, or annotation sources that are not directly disclosed.');
  }

  if (confidence === 'low' || confidence === 'undetermined') {
    stops.push(`Stop and request the object, input type, or user intent before deep analysis; route confidence is ${confidence}.`);
  }

  return stops;
}

function scoreRoutes(request: ListeningRequest): RouteScore[] {
  const scores = listeningModes.map<RouteScore>((mode) => ({ mode, score: 0, reasons: [] }));
  // A text that negates everything it names mentions its terms without naming anything: the
  // term rules stay silent and the only-negations rule speaks. Compute once per request.
  const onlyAbsences = namesOnlyAbsences(`${request.prompt ?? ''} ${request.objectName}`, everyTerm);

  for (const rule of routeRules) {
    if (!ruleMatches(rule, request, onlyAbsences)) continue;
    const score = scores.find((item) => item.mode === rule.mode);
    if (!score) continue;
    score.score += rule.weight;
    score.reasons.push(rule.reason);
  }

  if (request.audioInspection) {
    addScore(scores, 'signal-inspection-listening', 3, 'Decoded audio metadata is available.');
    addScore(scores, 'transductive-media-listening', 1, 'Uploaded audio still has an unknown capture and encoding chain.');
  }

  if (!request.prompt?.trim() && !request.audioInspection) {
    addScore(scores, 'acoulogical-object-listening', 1, 'No input was supplied; default to minimal perceptual caution.');
  }

  return scores.sort((a, b) => b.score - a.score);
}

function routeForScores(scores: RouteScore[]): RouteRole {
  const primary = firstScored(scores) ?? 'acoulogical-object-listening';
  const secondary = firstScored(scores, [primary]) ?? fallbackSecondary(primary);
  const corrective = firstCorrective(scores, [primary, secondary]) ?? fallbackCorrective(primary, secondary);

  return {
    primary_mode: primary,
    secondary_mode: secondary,
    corrective_mode: corrective,
  };
}

function ruleMatches(rule: RouteRule, request: ListeningRequest, onlyAbsences: boolean): boolean {
  const commandMatch = rule.commands?.includes(request.command as CommandName) ?? false;
  const inputMatch = rule.inputTypes?.includes(request.inputType) ?? false;
  const termMatch = rule.terms && !onlyAbsences ? hasAny(request, rule.terms) : false;
  const absenceMatch = rule.when === 'only_negations' && onlyAbsences;
  return commandMatch || inputMatch || termMatch || absenceMatch;
}

function addScore(scores: RouteScore[], mode: ListeningMode, weight: number, reason: string) {
  const score = scores.find((item) => item.mode === mode);
  if (!score) return;
  score.score += weight;
  score.reasons.push(reason);
}

function firstScored(scores: RouteScore[], excluded: ListeningMode[] = []): ListeningMode | null {
  return scores.find((score) => score.score > 0 && !excluded.includes(score.mode))?.mode ?? null;
}

function firstCorrective(scores: RouteScore[], excluded: ListeningMode[]): ListeningMode | null {
  return scores.find((score) => score.score > 0 && correctiveModes.includes(score.mode) && !excluded.includes(score.mode))?.mode ?? null;
}

function fallbackSecondary(primary: ListeningMode): ListeningMode {
  if (primary === 'signal-inspection-listening') return 'transductive-media-listening';
  if (primary === 'audiovisual-scenic-listening') return 'acoulogical-object-listening';
  if (primary === 'voice-speech-listening') return 'transductive-media-listening';
  if (primary === 'accessibility-normative-listening') return 'voice-speech-listening';
  if (primary === 'material-event-listening') return 'signal-inspection-listening';
  if (primary === 'ecological-posthuman-listening') return 'transductive-media-listening';
  if (primary === 'forensic-archival-listening') return 'signal-inspection-listening';
  if (primary === 'symbolic-fictional-listening') return 'embodied-affective-listening';
  if (primary === 'musical-aesthetic-listening') return 'acoulogical-object-listening';
  if (primary === 'memory-lineage-listening') return 'acoulogical-object-listening';
  if (primary === 'sovereign-listening') return 'critical-political-listening';
  if (primary === 'corpus-listening') return 'critical-political-listening';
  return 'signal-inspection-listening';
}

function fallbackCorrective(primary: ListeningMode, secondary: ListeningMode): ListeningMode {
  const preferred: ListeningMode[] = ['critical-political-listening', 'accessibility-normative-listening', 'transductive-media-listening', 'signal-inspection-listening', 'acoulogical-object-listening'];
  return preferred.find((mode) => mode !== primary && mode !== secondary) ?? 'critical-political-listening';
}

function routeReasoning(scores: RouteScore[], route: RouteRole): string[] {
  return [route.primary_mode, route.secondary_mode, route.corrective_mode].map((mode) => {
    const score = scores.find((item) => item.mode === mode);
    const reason = score?.reasons[0] ?? 'Selected as a balancing listening mode.';
    return `${mode}: ${reason}`;
  });
}

function availableEvidenceForInput(request: ListeningRequest): string[] {
  const evidence = [`input type: ${request.inputType}`];

  if (request.prompt?.trim()) {
    evidence.push('user supplied text prompt or description');
  }

  if (request.metadata) {
    evidence.push('user supplied metadata fields');
  }

  if (request.audioInspection) {
    evidence.push('browser decoded audio metadata, basic amplitude features, and limited spectral summary');
  }

  return evidence;
}

function unavailableEvidenceForInput(request: ListeningRequest): string[] {
  const unavailable = ['full recording chain', 'playback conditions', 'listener context'];

  if (!request.audioInspection) {
    unavailable.push('verified waveform data', 'verified spectrogram data', 'measured loudness or frequency distribution');
  }

  if (request.inputType === 'video') {
    unavailable.push('frame-accurate sound-image synchronization unless video inspection is supplied');
  }

  if (request.inputType === 'transcript') {
    unavailable.push('vocal timbre, prosody, accent, timing, and nonverbal sound unless audio is supplied');
  }

  return unavailable;
}

function risksForRoute(route: RouteRole, request: ListeningRequest): string[] {
  const risks = new Set<string>([
    'Prompt, transcript, metadata, decoded audio, and measured signal support different claim types.',
  ]);

  if (route.primary_mode === 'voice-speech-listening' || route.secondary_mode === 'voice-speech-listening') {
    risks.add('Voice must not be treated as proof of identity, emotion, consent, disability, age, gender, ethnicity, or geography.');
  }

  if (route.primary_mode === 'audiovisual-scenic-listening' || route.secondary_mode === 'audiovisual-scenic-listening') {
    risks.add('Sound-image synchronization must not be treated as proof of real-world causality.');
  }

  if (route.corrective_mode === 'accessibility-normative-listening' || hasAny(request, ['caption', 'accessibility', 'deaf', 'hearing'])) {
    risks.add('The report may assume a normative hearing listener unless access paths are named.');
  }

  if (route.corrective_mode === 'critical-political-listening') {
    risks.add('Cultural, archival, institutional, or platform stakes may be flattened if context is missing.');
  }

  if (route.corrective_mode === 'signal-inspection-listening') {
    risks.add('Technical uncertainty must be stated before source, event, or production claims.');
  }

  return Array.from(risks);
}

function mustNotAssume(request: ListeningRequest, route: RouteRole): string[] {
  const assumptions = [
    'Do not identify source, intention, identity, culture, or event sequence without evidence.',
    'Do not move theory, affect, or culture into inferred claims.',
    'Do not move speculation outside the speculative category.',
  ];

  if (!request.audioInspection) {
    assumptions.push('Do not claim measured audio traits from text-only input.');
  }

  if (route.primary_mode === 'voice-speech-listening' || route.secondary_mode === 'voice-speech-listening') {
    assumptions.push('Do not treat transcript text as the whole voice.');
  }

  if (route.primary_mode === 'audiovisual-scenic-listening') {
    assumptions.push('Do not invent missing visual or audio content.');
  }

  if ([route.primary_mode, route.secondary_mode, route.corrective_mode].includes('corpus-listening')) {
    assumptions.push('Do not infer training-set membership, licensing, consent, or jurisdiction from provider identity or model behavior.');
  }

  return assumptions;
}

function inferRecommendedCommand(scores: RouteScore[], request: ListeningRequest): CommandName {
  if (request.command && request.command !== '/route') return request.command;

  const top = firstScored(scores);
  if (top === 'voice-speech-listening') return '/voice';
  if (top === 'audiovisual-scenic-listening') return '/audiovision';
  if (top === 'accessibility-normative-listening') return '/access';
  if (top === 'ecological-posthuman-listening') return '/field';
  if (top === 'forensic-archival-listening') return '/forensic';
  if (top === 'transductive-media-listening') return '/transduce';
  if (top === 'signal-inspection-listening') return '/tech';
  if (top === 'symbolic-fictional-listening') return '/fiction';
  if (top === 'memory-lineage-listening') return '/remember';
  if (top === 'sovereign-listening') return '/covenant';
  if (top === 'corpus-listening') return '/corpus';

  if (hasAny(request, ['research', 'method', 'methodology', 'essay', 'study', 'thesis'])) {
    return '/method';
  }

  return '/listen';
}

function hasAny(request: ListeningRequest, terms: string[]): boolean {
  return hasAnyRequestTerm(request, terms, true);
}
