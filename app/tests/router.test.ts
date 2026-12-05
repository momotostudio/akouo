import assert from 'node:assert/strict';
import test from 'node:test';

import { createRouteDraft, createRoutingPlan } from '../src/akouo/router';
import { hasAnyTerm, namesOnlyAbsences, stripNegated } from '../src/akouo/textMatch';

test('stripNegated drops negated clauses while preserving positive clauses', () => {
  assert.equal(stripNegated('no speech, music or event'), '');
  assert.equal(stripNegated('without reverb, but bright metallic transient'), 'but bright metallic transient');
  assert.equal(stripNegated('no speech. audible hum'), 'audible hum');
});

test('namesOnlyAbsences detects pure absence descriptions', () => {
  const terms = ['speech', 'music', 'event', 'hum'];
  assert.equal(namesOnlyAbsences('no speech, music or event', terms), true);
  assert.equal(namesOnlyAbsences('no speech, but steady hum', terms), false);
  assert.equal(namesOnlyAbsences('steady hum', terms), false);
});

test('hasAnyTerm matches singular and plural forms', () => {
  assert.equal(hasAnyTerm('sharp transients and reflections', ['transient']), true);
  assert.equal(hasAnyTerm('silent room', ['transient']), false);
});

test('createRouteDraft and createRoutingPlan produce consistent evidence levels and modes', () => {
  const request = {
    objectName: 'courtyard recording',
    inputType: 'description' as const,
    prompt: 'no speech, music or event; empty courtyard silence',
  };
  const draft = createRouteDraft(request);
  const plan = createRoutingPlan(request);

  assert.equal(draft.object_listened_to, 'courtyard recording');
  assert.equal(draft.primary_mode, plan.mode_chain[0]?.mode);
  assert.equal(plan.evidence_level, 'prompt_only');
  assert.ok(plan.agent_handoff.summary.includes(draft.primary_mode));
  assert.ok(plan.stop_conditions.length > 0);
});
