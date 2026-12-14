import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { calls, project, review } from './reviewhelpers.mjs'

const put = (p, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(p.dir, rel)), { recursive: true })
  fs.writeFileSync(path.join(p.dir, rel), text)
}
const radar = (p) => spawnSync('sh', [path.join(p.dir, '.abmh/reviewer/radar.sh')], { cwd: p.dir, env: { PATH: '/usr/bin:/bin' }, encoding: 'utf8' })

test('a docs-only change hits no signal', () => {
  const p = project()
  put(p, 'README.md', 'login with your token, innerHTML, select * where ${id}\n')
  put(p, 'docs/auth.md', 'how auth works\n')
  assert.equal(radar(p).stdout, '')
})

test('a plain code change hits no signal', () => {
  const p = project()
  put(p, 'src/format.ts', 'export const total = (a: number, b: number) => a + b\n')
  assert.equal(radar(p).stdout, '')
})

test('raw SQL from input, an HTML sink and an auth file each hit', () => {
  const p = project()
  put(p, 'src/repo.ts', 'const rows = await db.query(`select * from clients where id = ${req.params.id}`)\n')
  put(p, 'src/view.tsx', 'el.innerHTML = note\n')
  put(p, 'src/auth/session.ts', 'export {}\n')
  const out = radar(p).stdout
  assert.match(out, /^sql-from-input \(src\/repo\.ts\)$/m)
  assert.match(out, /^html-sink \(src\/view\.tsx\)$/m)
  assert.match(out, /^auth \(src\/auth\/session\.ts\)$/m)
})

test('only added lines count in tracked files', () => {
  const p = project()
  put(p, 'a.txt', 'one\nel.innerHTML = x\n')
  assert.match(radar(p).stdout, /html-sink \(a\.txt\)/)
})

test('personal data, tenant ids and a new dependency hit', () => {
  const p = project()
  put(p, 'src/client.ts', 'type Client = { nif: string; company_id: string }\n')
  put(p, 'package.json', '{"dependencies":{"left-pad":"1.0.0"}}\n')
  const out = radar(p).stdout
  assert.match(out, /personal-data/)
  assert.match(out, /tenant-or-role/)
  assert.match(out, /dependencies \(package\.json\)/)
})

test('a request built from a template, SQL by concatenation or Kotlin interpolation, and a camelCase NIF hit', () => {
  const p = project()
  put(p, 'src/send.ts', 'await fetch(`${base}/hook`)\n')
  put(p, 'src/repo.ts', 'db.query("select * from t where id = " + id)\n')
  put(p, 'src/Repo.kt', 'val q = "select * from t where id = $id"\n')
  put(p, 'src/Client.kt', 'val clientNif: String\n')
  const out = radar(p).stdout
  assert.match(out, /outbound-request \(src\/send\.ts\)/)
  assert.match(out, /sql-from-input/)
  assert.match(out, /personal-data \(src\/Client\.kt\)/)
})

test('urls files are not database changes and removed lines do not count', () => {
  const p = project()
  put(p, 'src/urls.ts', 'export const home = "/"\n')
  assert.doesNotMatch(radar(p).stdout, /database/)
  const q = project()
  put(q, 'a.txt', 'one\nel.innerHTML = x\n')
  execFileSync('git', ['-C', q.dir, '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qam', 'sink'])
  put(q, 'a.txt', 'one\n')
  assert.equal(radar(q).stdout, '')
})

test('an untracked file name with sed metacharacters is read as data', () => {
  const p = project()
  put(p, 'src/a|b&c w x.ts', 'el.innerHTML = note\n')
  assert.match(radar(p).stdout, /html-sink \(src\/a\|b&c w x\.ts\)/)
  assert.ok(!fs.existsSync(path.join(p.dir, 'x.ts')))
})

test('review.sh adds the lens and tier alto only on a hit, and tells the coder', () => {
  const p = project()
  put(p, 'src/view.tsx', 'el.innerHTML = note\n')
  const result = review(p, ['--coder', 'claude', '--size', 'small'])
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /^Radar: html-sink \(src\/view\.tsx\)$/m)
  assert.match(calls(p), /Security radar: this change touches html-sink/)
  assert.match(calls(p), /SECURITY-LENS\.md/)
  assert.match(calls(p), /tier alto/)
  assert.match(result.stdout, /Notes: .*Radar: html-sink/)
})

test('review.sh without a hit sends no security text', () => {
  const p = project()
  put(p, 'a.txt', 'two\n')
  const result = review(p, ['--coder', 'claude', '--size', 'small'])
  assert.equal(result.status, 0, result.stderr)
  assert.doesNotMatch(result.stdout, /Radar:/)
  assert.doesNotMatch(calls(p), /Security radar/)
})
