export const claimCategories = [
  'heard',
  'measured',
  'inferred',
  'interpreted',
  'speculative',
  'undetermined',
] as const;

export type ClaimCategory = (typeof claimCategories)[number];

type Confidence = 'high' | 'medium' | 'low' | 'undetermined';

export type ClaimSource =
  | 'audio'
  | 'dsp'
  | 'metadata'
  | 'model'
  | 'transcript'
  | 'context'
  | 'memory'
  | 'human'
  | 'prompt'
  | 'description'
  | 'field_note'
  | 'sensor'
  | 'provider'
  | 'corpus'
  | 'other';

interface ClaimTimeRange {
  start_s: number;
  end_s: number;
}

export interface Claim {
  claim_id?: string;
  statement: string;
  confidence: Confidence;
  basis?: string;
  source?: ClaimSource;
  evidence_refs?: string[];
  aperture_refs?: string[];
  listening_pass_id?: string | null;
  auditory_scale?: AuditoryScale | null;
  alternatives?: string[];
  actionability?: 'none' | 'informational' | 'recommendation_only' | 'requires_authority' | 'contested';
  time_range?: ClaimTimeRange;
}

export type ClaimTaxonomy = Record<ClaimCategory, Claim[]>;

export const inputTypes = [
  'audio_file',
  'sound_prompt',
  'transcript',
  'field_note',
  'archive_note',
  'dataset_description',
  'spectrogram',
  'waveform',
  'video',
  'metadata',
  'model_output',
  'mixed',
  'unknown',
  'other',
] as const;

export type InputType = (typeof inputTypes)[number];

export const listeningModes = [
  'signal-inspection-listening',
  'acoulogical-object-listening',
  'embodied-affective-listening',
  'transductive-media-listening',
  'forensic-archival-listening',
  'ecological-posthuman-listening',
  'critical-political-listening',
  'musical-aesthetic-listening',
  'symbolic-fictional-listening',
  'audiovisual-scenic-listening',
  'voice-speech-listening',
  'accessibility-normative-listening',
  'material-event-listening',
  'memory-lineage-listening',
  'sovereign-listening',
  'corpus-listening',
  'agent-native-listening',
] as const;

export type ListeningMode = (typeof listeningModes)[number];

// The comparative output (`comparative-listening-output.schema.json`) compares fifteen modes:
// neither sovereign nor agent-native listening is one ear among the others.
type NonComparativeMode = 'sovereign-listening' | 'agent-native-listening';

export const comparativeListeningModes = listeningModes.filter(
  (mode): mode is Exclude<ListeningMode, NonComparativeMode> =>
    mode !== 'sovereign-listening' && mode !== 'agent-native-listening',
);

export type ComparativeListeningMode = (typeof comparativeListeningModes)[number];

export const comparativeModeKeys = {
  'signal-inspection-listening': 'signal_inspection',
  'acoulogical-object-listening': 'acoulogical_object',
  'embodied-affective-listening': 'embodied_affective',
  'transductive-media-listening': 'transductive_media',
  'forensic-archival-listening': 'forensic_archival',
  'ecological-posthuman-listening': 'ecological_posthuman',
  'critical-political-listening': 'critical_political',
  'musical-aesthetic-listening': 'musical_aesthetic',
  'symbolic-fictional-listening': 'symbolic_fictional',
  'audiovisual-scenic-listening': 'audiovisual_scenic',
  'voice-speech-listening': 'voice_speech',
  'accessibility-normative-listening': 'accessibility_normative',
  'material-event-listening': 'material_event',
  'memory-lineage-listening': 'memory_lineage',
  'corpus-listening': 'corpus_listening',
} as const satisfies Record<ComparativeListeningMode, string>;

type ComparativeModeKey = (typeof comparativeModeKeys)[ComparativeListeningMode];

type ComparativeModeComparison = Record<ComparativeModeKey, ListeningOutput>;

const skillIds = ['akouo-router', ...listeningModes, 'reference-layer'] as const;

export type SkillId = (typeof skillIds)[number];

export const commandNames = [
  '/listen',
  '/full-ear',
  '/study',
  '/tech',
  '/reference',
  '/litany',
  '/fiction',
  '/forensic',
  '/transduce',
  '/one-sound-many-ears',
  '/voice',
  '/audiovision',
  '/access',
  '/field',
  '/method',
  '/route',
  '/remember',
  '/covenant',
  '/corpus',
  '/orchestrate',
] as const;

export type CommandName = (typeof commandNames)[number];

export interface Mediations {
  technical: string[];
  cultural: string[];
  spatial: string[];
  bodily: string[];
  archival: string[];
  computational: string[];
}

export interface Risks {
  hallucination: string[];
  over_identification: string[];
  cultural_flattening: string[];
  forensic_overreach: string[];
  source_confusion: string[];
  aesthetic_overstatement: string[];
}

type ApparatusSubstrate =
  | 'human_ear'
  | 'asr_cascade'
  | 'audio_token_model'
  | 'speech_native_model'
  | 'dsp_toolchain'
  | 'hybrid_agent_stack'
  | 'text_only_agent'
  | 'unknown'
  | 'other';

interface Apparatus {
  substrate: ApparatusSubstrate;
  perception_sources?: string[];
  model_ids?: string[];
  sample_rate_hz?: number | null;
  channels?: number | null;
  bandwidth_limit_hz?: number | null;
  known_blind_spots: string[];
  capture_notes?: string[];
}

interface ListenerDeclaration {
  type: 'human' | 'agent' | 'hybrid' | 'community' | 'institution' | 'sensor' | 'habitat' | 'other_animal' | 'ensemble' | 'other';
  process?: string;
}

interface MemoryLinks {
  akousma_id?: string | null;
  akousmata_refs?: string[];
  lineage_note?: string | null;
}

export type ApertureKind =
  | 'direct_audio'
  | 'signal_measurement'
  | 'metadata'
  | 'transcript'
  | 'contextual_note'
  | 'human_report'
  | 'sensor_observation'
  | 'model_observation'
  | 'memory'
  | 'audiovisual'
  | 'haptic'
  | 'other';

export type AuditoryScale =
  | 'sample'
  | 'frame'
  | 'gesture'
  | 'event'
  | 'scene'
  | 'session'
  | 'archive'
  | 'lineage'
  | 'infrastructural'
  | 'planetary'
  | 'unknown';

export interface RouteDecision {
  id: string;
  gate: 'input' | 'capture' | 'inference' | 'memory' | 'output' | 'disclosure' | 'retention' | 'action';
  outcome: 'proceed' | 'pause' | 'defer' | 'abstain' | 'refuse' | 'withhold' | 'forget' | 'do_not_act';
  subject: string;
  reason: string;
  decided_at: string;
  authority: {
    mode: 'observe_only' | 'recommend' | 'request' | 'execute_scoped';
    actor: string;
    covenant_ref?: string | null;
    granted_by?: string | null;
    requires_confirmation: boolean;
    reversible: boolean;
  };
  receipt_ref?: string | null;
  count?: number | null;
  note?: string | null;
}

export interface ListeningPass {
  id: string;
  listener_id: string;
  route: string[];
  started_at: string;
  completed_at?: string | null;
  moment: { relation: 'live' | 'past_capture' | 'relisten' | 'archive' | 'seasonal' | 'prospective' | 'unknown'; scales: AuditoryScale[]; time_range?: ClaimTimeRange | null };
  source_refs: string[];
  claim_refs: string[];
  decision_refs: string[];
  influenced_by: Array<{ pass_id: string; effect: string }>;
  revision_of?: string | null;
  reorientation?: string | null;
}

export interface ListeningProvenance {
  listening_sources: Array<{
    id: string;
    kind: 'audio' | 'sensor' | 'dsp' | 'metadata' | 'transcript' | 'context' | 'human_report' | 'model' | 'memory' | 'audiovisual' | 'haptic' | 'none' | 'other';
    label: string;
    provider?: string | null;
    model_id?: string | null;
    revision?: string | null;
    jurisdiction?: string | null;
    disclosure_status: 'known' | 'partial' | 'unknown' | 'not_applicable';
    limitations?: string[];
  }>;
  cuts: Array<{
    id: string;
    stage: 'capture' | 'selection' | 'preprocessing' | 'classification' | 'routing' | 'output';
    operation: string;
    actor: string;
    basis: string;
    effect: string;
    reversible: boolean;
    source_ref?: string | null;
  }>;
  corpus_lineage: Array<{
    source_ref: string;
    disclosure_status: 'known' | 'partial' | 'unknown' | 'not_applicable';
    corpus_refs: string[];
    fine_tune_refs?: string[];
    limitations: string[];
  }>;
}

export interface ListeningEnsemble {
  id: string;
  kind: 'plural_listening' | 'ear_swarm';
  participant_ids: string[];
  listening_pass_ids: string[];
  influence_edges: Array<{ from_pass_id: string; to_pass_id: string; effect: string }>;
  permissions_preserved: boolean;
  disagreements_preserved: boolean;
  dissolution_rule: string;
}

export interface ListeningAperture {
  id: string;
  kind: ApertureKind;
  status: 'available' | 'unavailable' | 'withheld' | 'degraded';
  description?: string;
  limits?: string[];
}

export interface ListeningContext {
  contract: 'akouo/listening-context/v2';
  position: {
    relation_to_object: string;
    situation?: string | null;
    listening_identity_ref?: string | null;
    limitations: string[];
  };
  apertures: ListeningAperture[];
  auditory_scales: AuditoryScale[];
  sources_of_listening: Array<
    | 'audio'
    | 'dsp'
    | 'metadata'
    | 'transcript'
    | 'context'
    | 'human'
    | 'model'
    | 'memory'
    | 'audiovisual'
    | 'haptic'
    | 'none'
    | 'other'
  >;
  participants: Array<{
    id: string;
    type: 'human' | 'agent' | 'hybrid' | 'community' | 'institution' | 'sensor' | 'habitat' | 'other_animal' | 'ensemble' | 'other';
    role: string;
    standing?: 'listener' | 'listened_subject' | 'steward' | 'operator' | 'witness' | 'affected_party' | 'infrastructure' | 'represented_party' | 'other' | null;
    jurisdiction?: string | null;
    report_ref?: string | null;
  }>;
  action_authority: {
    mode: 'observe_only' | 'recommend' | 'request' | 'execute_scoped';
    scopes: string[];
    granted_by?: string | null;
    expires_at?: string | null;
    requires_confirmation: boolean;
    reversible?: boolean | null;
  };
  honest_absences: Array<{
    kind: 'unavailable' | 'withheld' | 'refused' | 'not_retained' | 'forgotten';
    subject: string;
    attributed_to: string;
    count?: number | null;
    note?: string | null;
  }>;
  listening_passes: ListeningPass[];
  route_decisions: RouteDecision[];
  ensemble_ref?: string | null;
  revision?: {
    id: string;
    revises?: string | null;
    reason?: string | null;
    created_at?: string | null;
  };
}

export interface ListeningOutput {
  object_listened_to: string;
  input_type: InputType;
  listening_mode: ListeningMode;
  listening_claims: ClaimTaxonomy;
  what_appears: string[];
  what_remains_hidden: string[];
  mediations: Mediations;
  risks: Risks;
  main_reading: string;
  alternative_reading: string;
  recommended_next_mode: ListeningMode | 'none' | 'undetermined';
  akouo_version?: string;
  apparatus?: Apparatus;
  listener?: ListenerDeclaration;
  memory?: MemoryLinks;
  listening_context?: ListeningContext;
  listening_provenance?: ListeningProvenance;
  listening_passes?: ListeningPass[];
  route_decisions?: RouteDecision[];
  ensemble?: ListeningEnsemble;
}

export interface RouterOutput {
  object_listened_to: string;
  input_type: InputType;
  user_intent: string;
  available_evidence: string[];
  unavailable_evidence: string[];
  primary_mode: ListeningMode;
  secondary_mode: ListeningMode;
  corrective_mode: ListeningMode;
  route_reasoning: string[];
  risks: string[];
  must_not_assume: string[];
  recommended_command: CommandName;
  recommended_next_mode: ListeningMode;
}

const evidenceLevels = [
  'none',
  'prompt_only',
  'metadata_only',
  'decoded_audio_metadata',
  'measured_signal',
  'transcript_or_caption',
  'contextual_note',
  'mixed',
] as const;

export type EvidenceLevel = (typeof evidenceLevels)[number];

export type RouteConfidence = 'high' | 'medium' | 'low' | 'undetermined';

type ModeChainRole = 'primary' | 'secondary' | 'corrective' | 'optional' | 'deferred';

export interface ModeChainItem {
  mode: ListeningMode;
  role: ModeChainRole;
  reason: string;
}

export interface ClaimPermissions {
  heard_allowed: boolean;
  measured_allowed: boolean;
  inferred_allowed: boolean;
  interpreted_allowed: boolean;
  speculative_allowed: boolean;
  must_include_undetermined: boolean;
}

interface AgentHandoff {
  summary: string;
  required_inputs: string[];
  forbidden_assumptions: string[];
  recommended_command: CommandName;
}

type ListeningBudget = 'light' | 'standard' | 'deep';

export interface RoutingPlan {
  object_listened_to: string;
  input_type: InputType;
  route_confidence: RouteConfidence;
  evidence_level: EvidenceLevel;
  mode_chain: ModeChainItem[];
  claim_permissions: ClaimPermissions;
  agent_handoff: AgentHandoff;
  stop_conditions: string[];
  budget?: ListeningBudget;
  preset_id?: string;
}

export interface CommandDefinition {
  name: CommandName;
  label: string;
  description: string;
  skillsCalled: SkillId[];
  executionOrder: string[];
  outputSchema: string;
}

export interface CommandOutput {
  command: CommandName;
  object_listened_to: string;
  input_type: InputType;
  skills_called: SkillId[];
  execution_order: string[];
  router_output?: RouterOutput;
  routing_plan?: RoutingPlan;
  outputs: ListeningOutput[];
  synthesis: string;
  claim_summary: ClaimTaxonomy;
  reference_map?: ReferenceMap;
  risks: string[];
  recommended_next_mode: ListeningMode | 'none' | 'undetermined';
  akouo_version?: string;
  preset_id?: string;
}

export interface ReferenceMap {
  concepts_triggered: string[];
  sonic_methodologies: string[];
  authors_or_traditions: string[];
  possible_research_routes: string[];
  research_questions: string[];
  cautions: string[];
  adjacent_modes: ListeningMode[];
}

export interface ComparativeListeningOutput {
  command: '/one-sound-many-ears';
  sound_object: string;
  input_type: InputType;
  mode_comparison: ComparativeModeComparison;
  shared_claim_summary: ClaimTaxonomy;
  contradictions: string[];
  productive_tensions: string[];
  most_responsible_reading: string;
  most_interesting_next_mode: ListeningMode | 'none' | 'undetermined';
}

export type CommandResult = CommandOutput | ComparativeListeningOutput;

export interface ListeningRequest {
  objectName: string;
  inputType: InputType;
  prompt?: string;
  command?: CommandName;
  metadata?: Record<string, string>;
  audioInspection?: AudioInspection;
}

export interface AudioInspection {
  fileName: string;
  fileType: string;
  fileSize: number;
  durationSeconds: number | null;
  sampleRate: number | null;
  channelCount: number | null;
  features?: AudioFeatures;
  measuredClaims: Claim[];
  warnings: string[];
}

export interface BandEnergy {
  sub: number;
  bass: number;
  lowMid: number;
  mid: number;
  high: number;
  air: number;
}

export interface AudioFeatures {
  peakDbfs: number | null;
  rmsDbfs: number | null;
  crestFactorDb: number | null;
  silenceRatio: number | null;
  zeroCrossingRate: number | null;
  dcOffset: number | null;
  spectralCentroidHz: number | null;
  spectralRolloffHz: number | null;
  spectralFlatness: number | null;
  spectralCentroidStdHz: number | null;
  bandEnergy: BandEnergy | null;
  integratedLufs: number | null;
  loudnessRangeLu: number | null;
  onsetCount: number | null;
  onsetDensityPerSec: number | null;
  bpmCandidate: number | null;
  interChannelCorrelation: number | null;
  stereoWidth: number | null;
  channelBalanceDb: number | null;
  clippedSampleRatio: number | null;
  analyzedSeconds: number | null;
}
