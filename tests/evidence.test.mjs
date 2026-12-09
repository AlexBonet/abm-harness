import { execFileSync, spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseArgs } from '../harness/evidence/args.mjs'
import { archiveCommand, clipFor, isBlocked, pickPort, sameLockfile } from '../harness/evidence/capture-lib.mjs'
import { loadMap, validateMap } from '../harness/evidence/featuremap.mjs'
import { slugOf } from '../harness/evidence/naming.mjs'
import { makeRepo, tempDir } from './helpers.mjs'

const RUN = path.join(path.dirname(fileURLToPath(import.meta.url)), '../harness/evidence/run.sh')
const VALID = { entries: [
  { id: 'home', name: 'Inicio', path: '/', capture: true },
  { id: 'falla-page', name: 'Ficha', path: '/falla/x', waitFor: 'h1', capture: true },
  { id: 'map', name: 'Mapa', path: '/mapa', capture: false, reason: 'does not load locally' },
] }

const evidence = (dir, args = []) => {
  const result = spawnSync('sh', [RUN, dir, ...args], { encoding: 'utf8' })
  return { code: result.status, out: result.stdout, err: result.stderr }
}

function configured({ yaml = 'evidence: on\nevidence_map: map.json\nevidence_base: HEAD\n', ignore = 'out/\n', map = VALID } = {}) {
  const dir = makeRepo({ '.abmh/harness.yaml': yaml, 'map.json': JSON.stringify(map), 'request.md': 'Cambiar el titular\n', '.gitignore': ignore, 'package.json': '{}\n' })
  execFileSync('git', ['-C', dir, 'add', '-A'])
  execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'base'])
  return dir
}

test('FR-01 the key absent prints one line, exits 0 and builds nothing', () => {
  const dir = makeRepo({ 'a.txt': 'x' })
  const result = evidence(dir)
  assert.equal(result.code, 0)
  assert.equal(result.out.trim().split('\n').length, 1)
  assert.match(result.out, /evidence: off/)
  assert.equal(fs.existsSync(path.join(dir, 'out')), false)
})

test('FR-01 evidence: off behaves like the key absent', () => {
  const dir = makeRepo({ '.abmh/harness.yaml': 'evidence: off\nevidence_map: map.json\n' })
  const result = evidence(dir, ['--request', 'none.md'])
  assert.equal(result.code, 0)
  assert.match(result.out, /evidence: off/)
  assert.equal(fs.existsSync(path.join(dir, 'out')), false)
})

test('FR-01 the options are parsed and unknown ones refused', () => {
  assert.deepEqual(parseArgs(['p', '--request', 'r.md', '--only', 'a,b', '--no-text']), { project: 'p', request: 'r.md', only: ['a', 'b'], noText: true })
  assert.match(parseArgs(['p', '--nope']).error, /unknown option/)
  assert.match(parseArgs([]).error, /usage/)
})

test('FR-02 a valid map passes and loads from a file', () => {
  assert.deepEqual(validateMap(VALID), [])
  const dir = tempDir()
  fs.writeFileSync(path.join(dir, 'm.json'), JSON.stringify(VALID))
  assert.equal(loadMap(path.join(dir, 'm.json')).entries.length, 3)
  assert.match(loadMap(path.join(dir, 'missing.json')).errors[0], /cannot read/)
})

const INVALID = [
  ['id', { id: 'Bad Id', name: 'n', path: '/', capture: true }],
  ['name', { id: 'a', name: '', path: '/', capture: true }],
  ['path', { id: 'a', name: 'n', path: 'x', capture: true }],
  ['waitFor', { id: 'a', name: 'n', path: '/', waitFor: 3, capture: true }],
  ['tap', { id: 'a', name: 'n', path: '/', tap: '', capture: true }],
  ['capture', { id: 'a', name: 'n', path: '/', capture: 'yes' }],
  ['reason', { id: 'a', name: 'n', path: '/', capture: false }],
]

for (const [field, entry] of INVALID) {
  test(`FR-02 an invalid ${field} names the entry and the field`, () => {
    const errors = validateMap({ entries: [entry] })
    assert.equal(errors.length, 1)
    assert.match(errors[0], new RegExp(`^entry [^:]+: field ${field} `))
  })
}

test('FR-02 a repeated id and an empty list are refused', () => {
  const twice = { id: 'a', name: 'n', path: '/', capture: true }
  assert.match(validateMap({ entries: [twice, twice] })[0], /entry a: field id is repeated/)
  assert.match(validateMap({ entries: [] })[0], /must not be empty/)
  assert.match(validateMap([])[0], /entries must be a list/)
})

test('FR-02 the run stops on an invalid map with the entry and field named', () => {
  const dir = configured({ map: { entries: [{ id: 'a', name: 'n', path: '/', capture: false }] } })
  const result = evidence(dir, ['--request', path.join(dir, 'request.md')])
  assert.equal(result.code, 2)
  assert.match(result.err, /entry a: field reason/)
})

test('FR-03 pure parts: blocked requests, archive command, port, lockfile, slug', async () => {
  assert.ok(isBlocked('https://eu.posthog.com/e/'))
  assert.ok(isBlocked('https://x.ingest.sentry.io/api'))
  assert.ok(isBlocked('https://p.supabase.co/rest/v1/sponsor_events?x=1'))
  assert.equal(isBlocked('http://127.0.0.1:4321/falla'), false)
  assert.deepEqual(archiveCommand('/p', 'staging'), ['git', ['-C', '/p', 'archive', '--format=tar', 'staging']])
  const port = await pickPort()
  assert.ok(port > 1023 && port < 65536)
  const left = makeRepo({ 'pnpm-lock.yaml': 'a' }, { git: false })
  const same = makeRepo({ 'pnpm-lock.yaml': 'a' }, { git: false })
  const other = makeRepo({ 'pnpm-lock.yaml': 'b' }, { git: false })
  assert.equal(sameLockfile(left, same), true)
  assert.equal(sameLockfile(left, other), false)
  assert.equal(slugOf('/x/Cambio del Titular!.md'), 'cambio-del-titular')
})

test('FR-03 the run stops with the install hint when Playwright is missing', () => {
  const dir = configured()
  const result = evidence(dir, ['--request', path.join(dir, 'request.md')])
  assert.equal(result.code, 2)
  assert.match(result.err, /pnpm add -D playwright/)
  assert.match(result.err, /playwright install chromium/)
})

test('FR-04 the run refuses an output path that is not git-ignored', () => {
  const dir = configured({ ignore: 'node_modules/\n' })
  const result = evidence(dir, ['--request', path.join(dir, 'request.md')])
  assert.equal(result.code, 2)
  assert.match(result.err, /not git-ignored/)
  assert.equal(fs.existsSync(path.join(dir, 'out')), false)
})

test('FR-01 an unknown base ref and an unknown --only id are refused before any build', () => {
  const dir = configured({ yaml: 'evidence: on\nevidence_map: map.json\nevidence_base: nope\n' })
  assert.match(evidence(dir, ['--request', path.join(dir, 'request.md')]).err, /base ref nope does not exist/)
  const ok = configured()
  assert.match(evidence(ok, ['--request', path.join(ok, 'request.md'), '--only', 'zzz']).err, /unknown ids: zzz/)
})

test('a capture is cut to three screens and never shorter than one', () => {
  assert.deepEqual(clipFor(9000), { x: 0, y: 0, width: 390, height: 2532 })
  assert.equal(clipFor(1272.4).height, 1273)
  assert.equal(clipFor(300).height, 844)
})
