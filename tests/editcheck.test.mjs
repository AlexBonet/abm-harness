import { execFileSync, spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { HARNESS, project, write } from './checkhelpers.mjs'
import { makeRepo, tempDir } from './helpers.mjs'

const SLASHES = '/'.repeat(2)
const LOOSE = ['an', 'y'].join('')
const COMMENT_LINE = `${SLASHES} note\nconst a = 1\n`
const LOOSE_LINE = `const a: ${LOOSE} = 1\n`
const UI_LINE = 'export const View = () => <p>Hello there</p>\n'
const DOMAIN_LINE = "import { useState } from 'react'\n"
const plainLines = (count) => 'const a = 1\n'.repeat(count)

function setup({ files = {}, stacks = ['astro-react'], yaml } = {}) {
  const dir = project({ files, stacks })
  fs.cpSync(path.join(HARNESS, 'reviewer'), path.join(dir, '.abmh/reviewer'), { recursive: true })
  if (yaml !== undefined) fs.writeFileSync(path.join(dir, '.abmh/harness.yaml'), `version: x\n${yaml}`)
  return dir
}

function hook(dir, input, env = {}, cwd = dir) {
  const stdin = typeof input === 'string' ? input : JSON.stringify(input)
  const result = spawnSync('sh', [path.join(dir, '.abmh/checks/edit-check.sh')], { cwd, input: stdin, encoding: 'utf8', env: { ...process.env, ...env } })
  return { code: result.status, out: result.stdout, err: result.stderr }
}

const edit = (dir, rel, extra = {}) => hook(dir, { session_id: 'sess', tool_name: 'Edit', tool_input: { file_path: path.join(dir, rel) }, ...extra })
const context = (result) => JSON.parse(result.out).hookSpecificOutput.additionalContext
const logOf = (dir) => {
  const file = path.join(dir, '.git/abmh-reviews/edit-checks.log')
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
}
const git = (dir, ...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' })
const commitAll = (dir) => {
  git(dir, 'add', '-A')
  git(dir, 'commit', '-q', '-m', 'base')
}

const CASES = [
  { id: 'COD-01', rel: 'src/domain/user.ts', text: DOMAIN_LINE, what: /framework, database or UI import inside the domain/, fix: /Depend on an interface declared in the domain/ },
  { id: 'COD-02', rel: 'src/big.ts', text: plainLines(301), what: /301 more than 300 lines/, fix: /Split the file by responsibility/ },
  { id: 'COD-03', rel: 'src/note.ts', text: COMMENT_LINE, what: /code comment/, fix: /Delete the comment/ },
  { id: 'COD-04', rel: 'src/loose.ts', text: LOOSE_LINE, what: /any type/, fix: /Replace `any` with the real type/ },
  { id: 'COD-05', rel: 'src/view.tsx', text: UI_LINE, what: /UI text outside the i18n resources/, fix: /Move the text to the project's i18n resources/ },
]

for (const item of CASES) {
  test(`${item.id} is reported on the edited file with its line and fix sentence`, () => {
    const dir = setup({ files: { [item.rel]: item.text } })
    const result = edit(dir, item.rel)
    assert.equal(result.code, 0)
    const lines = context(result).split('\n')
    const hit = lines.findIndex((line) => line.startsWith(`${item.id} ${item.rel}:`))
    assert.ok(hit >= 0, context(result))
    assert.match(lines[hit], item.what)
    assert.match(lines[hit + 1], item.fix)
    assert.deepEqual(lines.filter((line) => /^COD-0\d /.test(line)).map((line) => line.slice(0, 6)), [item.id])
  })
}

test('the edit hook uses the kotlin stack for a kotlin file and never reads other files', () => {
  const dir = setup({ stacks: ['kotlin', 'astro-react'], files: { 'app/A.kt': `class A {\n    ${SLASHES} note\n}\n`, 'app/B.kt': `${SLASHES} other\n` } })
  const text = context(edit(dir, 'app/A.kt'))
  assert.match(text, /^COD-03 app\/A\.kt:2 code comment/)
  assert.doesNotMatch(text, /B\.kt/)
})

test('modes: off is silent, warn returns context with exit 0, block exits 2 with the message on stderr', () => {
  const files = { 'src/note.ts': COMMENT_LINE }
  const off = setup({ files, yaml: 'edit_checks: off\n' })
  assert.deepEqual(edit(off, 'src/note.ts'), { code: 0, out: '', err: '' })
  assert.equal(logOf(off), '')
  const warn = setup({ files, yaml: 'edit_checks: warn\n' })
  const warned = edit(warn, 'src/note.ts')
  assert.equal(warned.code, 0)
  assert.equal(JSON.parse(warned.out).hookSpecificOutput.hookEventName, 'PostToolUse')
  assert.match(context(warned), /COD-03 src\/note\.ts:1 code comment\n {2}Fix: /)
  const block = setup({ files, yaml: 'edit_checks: block\n' })
  const blocked = edit(block, 'src/note.ts')
  assert.equal(blocked.code, 2)
  assert.equal(blocked.out, '')
  assert.match(blocked.err, /COD-03 src\/note\.ts:1 code comment\n {2}Fix: /)
})

test('a missing edit_checks setting means warn and a clean file is silent', () => {
  const dir = setup({ files: { 'src/note.ts': COMMENT_LINE, 'src/ok.ts': 'export const a = 1\n' } })
  assert.equal(edit(dir, 'src/note.ts').code, 0)
  assert.match(edit(dir, 'src/note.ts').out, /additionalContext/)
  assert.deepEqual(edit(dir, 'src/ok.ts'), { code: 0, out: '', err: '' })
})

test('every tool the hook handles is accepted and the notebook path is read', () => {
  const dir = setup({ files: { 'src/note.ts': COMMENT_LINE } })
  const target = path.join(dir, 'src/note.ts')
  for (const tool of ['Edit', 'Write', 'MultiEdit']) {
    assert.match(hook(dir, { session_id: 'sess', tool_name: tool, tool_input: { file_path: target } }).out, /COD-03/, tool)
  }
  assert.match(hook(dir, { session_id: 'sess', tool_name: 'NotebookEdit', tool_input: { notebook_path: target } }).out, /COD-03/)
})

test('not source code, no stack, broken input and outside any project all end silently with exit 0', () => {
  const silent = { code: 0, out: '', err: '' }
  const dir = setup({ files: { 'README.md': `${SLASHES} x\n`, 'src/note.ts': COMMENT_LINE } })
  assert.deepEqual(edit(dir, 'README.md'), silent)
  assert.deepEqual(hook(dir, { session_id: 's', tool_name: 'Bash', tool_input: { command: 'ls' } }), silent)
  assert.deepEqual(hook(dir, { session_id: 's', tool_name: 'Edit', tool_input: { file_path: path.join(dir, 'src/missing.ts') } }), silent)
  for (const broken of ['', 'not json', '{"tool_name":"Edit"', '{}']) assert.deepEqual(hook(dir, broken), silent, broken)
  const bare = setup({ stacks: [], files: { 'src/note.ts': COMMENT_LINE } })
  assert.deepEqual(edit(bare, 'src/note.ts'), silent)
  const outside = tempDir()
  write(outside, 'a.ts', COMMENT_LINE)
  assert.deepEqual(hook(dir, { session_id: 's', tool_name: 'Edit', tool_input: { file_path: path.join(outside, 'a.ts') } }), silent)
  assert.equal(logOf(dir), '')
})

test('COD-01 stays silent without a domain folder and follows domain_dir when configured', () => {
  const plain = setup({ files: { 'src/user.ts': DOMAIN_LINE } })
  assert.equal(edit(plain, 'src/user.ts').out, '')
  const configured = setup({ files: { 'core/user.ts': DOMAIN_LINE }, yaml: 'domain_dir: core\n' })
  assert.match(context(edit(configured, 'core/user.ts')), /^COD-01 core\/user\.ts:1 /)
})

test('a pre-existing break does not block and is reported once per file and session; a new one blocks', () => {
  const dir = setup({ files: { 'src/note.ts': COMMENT_LINE }, yaml: 'edit_checks: block\n' })
  commitAll(dir)
  assert.deepEqual(edit(dir, 'src/note.ts').code, 0)
  assert.match(edit(dir, 'src/note.ts', { session_id: 'other' }).out, /COD-03/)
  assert.equal(edit(dir, 'src/note.ts', { session_id: 'other' }).out, '')
  write(dir, 'src/note.ts', `${COMMENT_LINE}${SLASHES} second\n`)
  const result = edit(dir, 'src/note.ts')
  assert.equal(result.code, 2)
  assert.match(result.err, /COD-03 src\/note\.ts:1 .*\nCOD-03 src\/note\.ts:3 /s)
})

test('in warn mode a new break is always reported while an old one is reported only once', () => {
  const dir = setup({ files: { 'src/note.ts': COMMENT_LINE } })
  commitAll(dir)
  assert.match(edit(dir, 'src/note.ts').out, /COD-03/)
  assert.equal(edit(dir, 'src/note.ts').out, '')
  write(dir, 'src/note.ts', `${COMMENT_LINE}${SLASHES} second\n`)
  assert.match(edit(dir, 'src/note.ts').out, /COD-03/)
})

test('a tracked file that was clean blocks on its first new break', () => {
  const dir = setup({ files: { 'src/ok.ts': 'export const a = 1\n' }, yaml: 'edit_checks: block\n' })
  commitAll(dir)
  write(dir, 'src/ok.ts', `export const a = 1\n${LOOSE_LINE}`)
  assert.equal(edit(dir, 'src/ok.ts').code, 2)
})

test('hits are logged with date, project, rule and file, and counted per project and rule', () => {
  const dir = setup({ files: { 'src/note.ts': COMMENT_LINE, 'src/loose.ts': LOOSE_LINE } })
  edit(dir, 'src/note.ts')
  edit(dir, 'src/note.ts')
  edit(dir, 'src/loose.ts')
  const rows = logOf(dir).trim().split('\n').map((line) => line.split('\t'))
  assert.equal(rows.length, 3)
  assert.match(rows[0][0], /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/)
  assert.deepEqual(rows[0].slice(1), [path.basename(dir), 'COD-03', 'src/note.ts'])
  const stats = spawnSync('sh', [path.join(dir, '.abmh/checks/edit-stats.sh'), dir], { encoding: 'utf8' })
  assert.equal(stats.status, 0)
  assert.deepEqual(stats.stdout.trim().split('\n'), [`2\t${path.basename(dir)}\tCOD-03`, `1\t${path.basename(dir)}\tCOD-04`])
})

test('the hook never touches the reviewer state files', () => {
  const dir = setup({ files: { 'src/note.ts': COMMENT_LINE } })
  edit(dir, 'src/note.ts')
  const names = fs.readdirSync(path.join(dir, '.git/abmh-reviews'))
  assert.deepEqual(names.filter((name) => /^(track|mark)-/.test(name)), [])
})

test('past the time budget the hook exits 0 without a message and logs NOT RUN', () => {
  const dir = setup({ files: { 'src/note.ts': COMMENT_LINE } })
  write(dir, '.abmh/checks/cod-03.sh', 'sleep 5\n')
  const started = Date.now()
  const slow = hook(dir, { session_id: 's', tool_name: 'Edit', tool_input: { file_path: path.join(dir, 'src/note.ts') } }, { ABMH_EDIT_BUDGET: '1' })
  assert.deepEqual([slow.code, slow.out, slow.err], [0, '', ''])
  assert.ok(Date.now() - started < 4000)
  assert.match(logOf(dir), /\tNOT RUN\tsrc\/note\.ts/)
})

test('a rule that fails without naming a line is NOT RUN and stays silent', () => {
  const dir = setup({ files: { 'src/note.ts': COMMENT_LINE } })
  write(dir, '.abmh/checks/cod-03.sh', 'echo broken\nexit 1\n')
  assert.deepEqual(edit(dir, 'src/note.ts'), { code: 0, out: '', err: '' })
  assert.match(logOf(dir), /\tNOT RUN\tsrc\/note\.ts/)
})

test('web_syntax true sends the file through the syntax-aware check', () => {
  const body = plainLines(300).trimEnd()
  const aware = setup({ files: { 'src/long.ts': `${body}\nconst b = 2` }, yaml: 'web_syntax: true\n' })
  assert.match(context(edit(aware, 'src/long.ts')), /^COD-02 src\/long\.ts:301 more than 300 lines/)
  const plain = setup({ files: { 'src/long.ts': `${body}\nconst b = 2` } })
  assert.equal(edit(plain, 'src/long.ts').out, '')
  const noCompiler = setup({ files: { 'src/note.ts': COMMENT_LINE }, yaml: 'web_syntax: true\n' })
  assert.deepEqual(edit(noCompiler, 'src/note.ts'), { code: 0, out: '', err: '' })
  assert.match(logOf(noCompiler), /\tNOT RUN\tsrc\/note\.ts/)
})

test('the project is the nearest folder with its own harness.yaml', () => {
  const dir = setup({ files: { 'sub/src/note.ts': COMMENT_LINE }, yaml: 'edit_checks: block\n' })
  write(dir, 'sub/.abmh/harness.yaml', 'version: x\nedit_checks: off\n')
  assert.deepEqual(edit(dir, 'sub/src/note.ts'), { code: 0, out: '', err: '' })
})

test('a project without its own harness.yaml uses the git top level and the hook harness settings', () => {
  const hooked = setup({ yaml: 'edit_checks: block\n' })
  const other = makeRepo({ 'src/note.ts': COMMENT_LINE })
  const result = hook(hooked, { session_id: 's', tool_name: 'Edit', tool_input: { file_path: path.join(other, 'src/note.ts') } })
  assert.equal(result.code, 2)
  assert.match(result.err, /COD-03 src\/note\.ts:1 code comment/)
  assert.match(fs.readFileSync(path.join(other, '.git/abmh-reviews/edit-checks.log'), 'utf8'), /COD-03\tsrc\/note\.ts/)
})

test('check.sh output is the same with the edit scripts installed', () => {
  const dir = setup({ files: { 'src/note.ts': COMMENT_LINE } })
  const run = () => spawnSync('sh', [path.join(dir, '.abmh/checks/check.sh'), 'prueba'], { cwd: dir, encoding: 'utf8' }).stdout
  const before = run()
  edit(dir, 'src/note.ts')
  assert.equal(run(), before)
  assert.match(before, /FAIL COD-03/)
})
