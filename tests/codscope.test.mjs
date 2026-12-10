import { execFileSync, spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { HARNESS, project, sh, write } from './checkhelpers.mjs'
import { detectStacks } from '../src/stacks.mjs'
import { makeRepo } from './helpers.mjs'

const SLASHES = '/'.repeat(2)
const LOOSE = ['An', 'y'].join('')
const lines = (count) => 'let a = 1\n'.repeat(count)
const PRUNED = ['.hidden', 'venv', 'Pods', 'site-packages', 'DerivedData', 'Vendor', 'vendor', '.netlify/functions']

const BREAKS = {
  'cod-02': { text: lines(301), stack: 'swift' },
  'cod-03': { text: `${SLASHES} note\nlet a = 1\n`, stack: 'swift' },
  'cod-04': { text: `let a: ${LOOSE} = 1\n`, stack: 'swift' },
  'cod-05': { text: '<p>Hello world</p>\n', stack: 'astro-react', file: 'x.tsx' },
}

for (const [id, item] of Object.entries(BREAKS)) {
  test(`${id} ignores hidden and generated folders and still reports the same break elsewhere`, () => {
    const name = item.file ?? 'X.swift'
    const files = { [`app/${name}`]: item.text }
    for (const folder of PRUNED) files[`${folder}/${name}`] = item.text
    const result = sh(project({ files, stacks: [item.stack] }), `${id}.sh`)
    assert.equal(result.code, 1, result.out)
    assert.doesNotMatch(result.out, /hidden|venv|Pods|site-packages|DerivedData|endor|netlify/)
    assert.match(result.out, /app\//)
  })
}

test('COD-06 compares only files outside pruned folders', () => {
  const same = 'func same(a: Int) -> Int { a }\n'
  assert.equal(sh(project({ files: { 'a/A.swift': same, '.agents/B.swift': same }, stacks: ['swift'] }), 'cod-06.sh').code, 0)
  assert.equal(sh(project({ files: { 'a/A.swift': same, 'b/B.swift': same }, stacks: ['swift'] }), 'cod-06.sh').code, 1)
})

test('COD-01 does not look for a domain folder inside hidden or generated folders', () => {
  const dir = project({ files: { '.agents/skills/Domain/A.swift': 'import SwiftUI\n', 'Pods/Domain/B.swift': 'import SwiftUI\n' }, stacks: ['swift'] })
  assert.equal(sh(dir, 'cod-01.sh').code, 2)
})

test('hidden files are still scanned by the security check', () => {
  const secret = ['gh', 'p_', 'AbCdEfGh1234567890AbCdEfGh1234567890'].join('')
  const dir = project({ files: { '.codex/config.toml': `token = '${secret}'\n` } })
  write(dir, '.abmh/harness.yaml', 'version: x\nprofile: universal\ndocsDir: 00-docs\n')
  assert.equal(sh(dir, 'sec-01.sh').code, 1)
})

const hookSetup = (files) => {
  const dir = project({ files, stacks: ['swift'] })
  fs.cpSync(path.join(HARNESS, 'reviewer'), path.join(dir, '.abmh/reviewer'), { recursive: true })
  return dir
}
const hook = (dir, rel) => {
  const input = JSON.stringify({ session_id: 's', tool_name: 'Edit', tool_input: { file_path: path.join(dir, rel) } })
  const result = spawnSync('sh', [path.join(dir, '.abmh/checks/edit-check.sh')], { cwd: dir, input, encoding: 'utf8' })
  return { code: result.status, out: result.stdout }
}

test('the edit hook is silent inside pruned folders and reports the same break in a normal one', () => {
  const text = `${SLASHES} note\nlet a = 1\n`
  const dir = hookSetup({ 'app/A.swift': text, '.hidden/A.swift': text, 'venv/A.swift': text, 'Pods/A.swift': text })
  for (const rel of ['.hidden/A.swift', 'venv/A.swift', 'Pods/A.swift']) assert.deepEqual(hook(dir, rel), { code: 0, out: '' }, rel)
  const hit = hook(dir, 'app/A.swift')
  assert.equal(hit.code, 0)
  assert.match(JSON.parse(hit.out).hookSpecificOutput.additionalContext, /^COD-03 app\/A\.swift:1 code comment/)
})

const swift = (id, files) => sh(project({ files, stacks: ['swift'] }), `${id}.sh`)

test('Swift: a comment, a MARK, Any, 301 lines, a SwiftUI import in Domain and a duplicated function fail with their id', () => {
  const comment = swift('cod-03', { 'A.swift': `${SLASHES} MARK: - Section\nlet a = 1 ${SLASHES} tail\n/// doc\n` })
  assert.deepEqual([comment.code, comment.out.trim().split('\n')], [1, ['A.swift:1 code comment', 'A.swift:2 code comment', 'A.swift:3 code comment']])
  const loose = swift('cod-04', { 'A.swift': `let a: ${LOOSE}\nlet b = x as ${LOOSE}\nlet c = y as? ${LOOSE}\nlet d: [${LOOSE}] = []\nlet e: [String: ${LOOSE}] = [:]\nlet f = Box<${LOOSE}>()\n` })
  assert.equal(loose.out.trim().split('\n').length, 6)
  assert.equal(swift('cod-02', { 'Big.swift': lines(301), 'Ok.swift': lines(300) }).out.trim(), 'Big.swift:301 more than 300 lines')
  const domain = swift('cod-01', { 'App/Domain/User.swift': 'import Foundation\nimport SwiftUI\n', 'App/Data/Repo.swift': 'import AppKit\n' })
  assert.deepEqual([domain.code, domain.out.trim()], [1, 'App/Domain/User.swift:2 framework, database or UI import inside the domain'])
  const duplicated = swift('cod-06', { 'A.swift': 'func parse(text: String) -> Int { 1 }\n', 'B.swift': 'public func parse(text: String) -> Int { 2 }\n', 'C.swift': 'struct C {\n    func parse(text: String) -> Int { 3 }\n}\n' })
  assert.deepEqual([duplicated.code, duplicated.out.trim()], [1, 'parse(text: String) duplicated in A.swift B.swift'])
})

test('Swift: AnyView, any Protocol, AnyObject, tool directives and string-catalog text do not fail', () => {
  const clean = [
    '// swift-tools-version:5.9',
    '// swiftlint:disable line_length',
    'let view: AnyView',
    'let box: any Shape',
    'let owner: AnyObject',
    'let key: AnyHashable',
    'let company = 1',
    'let url = "https://example.com"',
    'Text("Guardar cambios")',
    'private func helper(a: Int) -> Int { a }',
    '',
  ].join('\n')
  for (const id of ['cod-03', 'cod-04', 'cod-05', 'cod-06']) {
    const result = swift(id, { 'Package.swift': clean, 'A.swift': 'private func helper(a: Int) -> Int { a }\n', 'B.swift': 'private func helper(a: Int) -> Int { a }\n' })
    assert.equal(result.code, id === 'cod-05' ? 2 : 0, `${id}: ${result.out}`)
  }
  assert.equal(swift('cod-01', { 'Domain/A.swift': 'import Foundation\nimport Combine\n' }).code, 0)
})

test('Swift: tests folders and files are skipped by COD-06', () => {
  const same = 'func helper(a: Int) -> Int { a }\n'
  assert.equal(swift('cod-06', { 'A.swift': same, 'MacplusTests/B.swift': same, 'C/XTests.swift': same }).code, 0)
})

test('Swift is detected from Package.swift, an .xcodeproj or a .swift file and skips generated folders', () => {
  assert.deepEqual(detectStacks(makeRepo({ 'Package.swift': '' })).map((item) => item.pack), ['code-swift'])
  assert.match(detectStacks(makeRepo({ 'App.xcodeproj/project.pbxproj': '' }))[0].reason, /App\.xcodeproj/)
  assert.match(detectStacks(makeRepo({ 'Sources/App/main.swift': '' }))[0].reason, /main\.swift/)
  assert.deepEqual(detectStacks(makeRepo({ 'Pods/X/a.swift': '', 'DerivedData/b.swift': '' })), [])
})

test('the swift stack file ships with its pack', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(HARNESS, 'packs.json'), 'utf8'))
  assert.deepEqual(manifest.packs['code-swift'], { kind: 'stack', files: ['packs/code-swift.md', 'checks/stack/swift.sh'] })
  assert.ok(execFileSync('git', ['-C', HARNESS, 'ls-files', '--others', '--cached', 'checks/stack/swift.sh'], { encoding: 'utf8' }).includes('swift.sh'))
})

test('cod-05 reports NOT RUN, never PASS, for a stack that does not evaluate UI text', () => {
  const result = sh(project({ files: { 'app/X.swift': 'let a = 1\n' }, stacks: ['swift'] }), 'cod-05.sh')
  assert.equal(result.code, 2, result.out)
  assert.match(result.out, /not evaluated/)
})

test('cod-01 stays silent for an installed stack that has no source files in the project', () => {
  const dir = project({ files: { 'app/domain/A.kt': 'package a\n' }, stacks: ['kotlin', 'swift'] })
  const result = sh(dir, 'cod-01.sh')
  assert.equal(result.code, 0, result.out)
  assert.doesNotMatch(result.out, /no Domain folder/)
})

test('cod-05 prints nothing for a stack that does not evaluate UI text and has no files in the project', () => {
  const result = sh(project({ files: { 'app/a.kt': 'val a = 1\n' }, stacks: ['kotlin', 'swift'] }), 'cod-05.sh')
  assert.equal(result.code, 0, result.out)
  assert.equal(result.out.trim(), '')
})
