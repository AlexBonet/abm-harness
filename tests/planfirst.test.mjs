import assert from 'node:assert/strict'
import { test } from 'node:test'
import { guard, project } from './reviewhelpers.mjs'

const prompt = (extra) => guard(project(), 'prompt', { session_id: 's', prompt: 'arregla esto' }, extra)

test('each message of a person brings the plan-first reminder', () => {
  const result = prompt({ CLAUDE_CODE_ENTRYPOINT: 'cli' })
  assert.equal(result.status, 0)
  assert.match(result.stdout, /mini plan/)
  assert.match(result.stdout, /\u2753 and stop/)
  assert.match(result.stdout, /sin plan/)
})

test('runs without a person and the Reviewer get no reminder', () => {
  assert.equal(prompt({ CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' }).stdout, '')
  assert.equal(prompt({ ABMH_REVIEWING: '1' }).stdout, '')
})
