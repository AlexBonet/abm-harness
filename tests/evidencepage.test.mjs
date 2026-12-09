import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { assemble } from '../harness/evidence/page.mjs'
import { CLAUDE_COMMAND_ENV, describeScreens, parseReply } from '../harness/evidence/text.mjs'
import { tempDir } from './helpers.mjs'

const PNG_A = Buffer.from('89504e470d0a1a0a0000000a', 'hex')
const PNG_B = Buffer.from('89504e470d0a1a0a0000000b', 'hex')

function fixture() {
  const dir = tempDir()
  const files = { 'home-before.png': PNG_A, 'home-after.png': PNG_A, 'list-before.png': PNG_A, 'list-after.png': PNG_B }
  for (const [name, bytes] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), bytes)
  const entries = [
    { id: 'home', name: 'Inicio', capture: true, before: { file: 'home-before.png' }, after: { file: 'home-after.png' } },
    { id: 'list', name: 'Lista', capture: true, before: { file: 'list-before.png' }, after: { file: 'list-after.png' } },
    { id: 'falla-page', name: 'Ficha', capture: true, before: { file: 'x.png' }, after: { error: 'timeout loading http://127.0.0.1:9/falla' } },
    { id: 'map', name: 'Mapa', capture: false, reason: 'does not load locally' },
  ]
  const text = { ok: true, asked: ['Cambiar el titular'], screens: { home: ['Titular nuevo'], list: ['Lista igual'] } }
  const model = { request: 'Cambiar <el> titular', base: { ref: 'staging', commit: 'abc1234' }, work: { commit: 'def5678', dirty: true }, entries, text }
  return { dir, model }
}

test('FR-04 the page keeps the map order, marks igual only on identical files and shows NOT RUN blocks', () => {
  const { dir, model } = fixture()
  const html = assemble(model, dir)
  const order = ['Inicio', 'Lista', 'Ficha', 'Mapa'].map((name) => html.indexOf(`<h2>${name}`))
  assert.deepEqual([...order].sort((a, b) => a - b), order)
  assert.ok(order.every((index) => index > 0))
  assert.equal((html.match(/class="mark"/g) ?? []).length, 1)
  assert.match(html, /<h2>Inicio<span class="mark">igual<\/span>/)
  assert.match(html, /<h2>Lista<\/h2>/)
  assert.match(html, /NOT RUN: Después: timeout loading &lt;url&gt;|NOT RUN: Antes: sin imagen/)
  assert.match(html, /NOT RUN: No capturado\. does not load locally/)
})

test('FR-04 the page names the request and both commits, escapes text and uses relative images', () => {
  const { dir, model } = fixture()
  const html = assemble(model, dir)
  assert.match(html, /Cambiar &lt;el&gt; titular/)
  assert.match(html, /staging en abc1234/)
  assert.match(html, /def5678, con cambios sin confirmar/)
  assert.match(html, /src="home-before\.png"/)
})

test('FR-04 the page loads nothing from the network and has no approve control', () => {
  const { dir, model } = fixture()
  const html = assemble(model, dir)
  assert.equal(/http/i.test(html), false)
  assert.equal(/<(button|form|input|script|link)\b/i.test(html), false)
  assert.equal(/aprobar|approve/i.test(html), false)
})

test('FR-05 the model text is shown under a label saying it approves nothing', () => {
  const { dir, model } = fixture()
  const html = assemble(model, dir)
  assert.match(html, /Titular nuevo/)
  assert.match(html, /Texto escrito por un modelo\. No aprueba nada\./)
})

test('FR-05 NOT RUN text and --no-text still build the page', () => {
  const { dir, model } = fixture()
  assert.match(assemble({ ...model, text: { ok: false, error: 'timeout after 60 s' } }, dir), /NOT RUN: timeout after 60 s/)
  assert.match(assemble({ ...model, text: { skipped: true } }, dir), /--no-text/)
})

const stub = (body) => {
  const dir = tempDir()
  const file = path.join(dir, 'stub.mjs')
  fs.writeFileSync(file, body)
  return { [CLAUDE_COMMAND_ENV]: `node ${file}` }
}

const SCREENS = [{ id: 'home', name: 'Inicio', file: '/x/home-after.png' }]

test('FR-05 a stubbed model call returns the parsed text, clipped to its limits', async () => {
  const reply = JSON.stringify({ asked: ['a', 'b', 'c', 'd'], screens: { home: ['1', '2', '3'] } })
  const env = stub(`process.stdin.resume();process.stdin.on('end',()=>console.log('noise ${reply.replace(/'/g, '')} end'))`)
  const result = await describeScreens({ request: 'r', screens: SCREENS, outDir: '/x', env })
  assert.equal(result.ok, true)
  assert.deepEqual(result.asked, ['a', 'b', 'c'])
  assert.deepEqual(result.screens.home, ['1', '2'])
})

test('FR-05 a failing model call gives NOT RUN data, not an exception', async () => {
  const result = await describeScreens({ request: 'r', screens: SCREENS, outDir: '/x', env: stub('process.exit(3)') })
  assert.equal(result.ok, false)
  assert.match(result.error, /exited with 3/)
})

test('FR-05 a model call over the timeout is killed and reported', async () => {
  const result = await describeScreens({ request: 'r', screens: SCREENS, outDir: '/x', env: stub('setTimeout(()=>{},20000)'), timeoutMs: 300 })
  assert.equal(result.ok, false)
  assert.match(result.error, /timeout/)
})

test('FR-05 a reply that is not JSON is a failure and no screens means no call', async () => {
  assert.equal(parseReply('hello').ok, false)
  assert.equal(parseReply('{broken').ok, false)
  const result = await describeScreens({ request: 'r', screens: [], outDir: '/x', env: {} })
  assert.equal(result.ok, false)
})

test('a reply that lost its closing brace is still read', () => {
  const parsed = parseReply('{"asked":["a"],"screens":{"home":["b"]}')
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.screens.home, ['b'])
  assert.equal(parseReply('{"asked":[').ok, false)
})
