import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

export const CLAUDE_COMMAND_ENV = 'ABMH_EVIDENCE_CLAUDE'
export const TEXT_TIMEOUT_MS = 60000

const quote = (value) => `'${value.replace(/'/g, `'\\''`)}'`

export const defaultCommand = (outDir) => `claude -p --model haiku --allowedTools Read --add-dir ${quote(outDir)}`

export function buildPrompt(request, screens) {
  const list = screens.map((screen) => `- ${screen.id} (${screen.name}): ${screen.file}`).join('\n')
  return [
    'You write short Spanish texts for a page that shows an interface change. Look at each image with the Read tool.',
    'Reply with JSON only, no other text: {"asked":["..."],"screens":{"<id>":["..."]}}.',
    '"asked": at most 3 short lines saying what the request below asked for.',
    '"screens": for each id, at most 2 short lines saying what is seen in the image.',
    `Request:\n${request}`,
    `Screens:\n${list}`,
  ].join('\n\n')
}

const clip = (value, max) => (Array.isArray(value) ? value.filter((line) => typeof line === 'string' && line.trim() !== '').slice(0, max) : [])

const parseLoose = (text) => {
  for (const tail of ['', '}', '}}']) {
    try {
      return JSON.parse(text + tail)
    } catch {
      continue
    }
  }
  return null
}

export function parseReply(raw) {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end < start) return { ok: false, error: 'the model reply has no JSON' }
  const data = parseLoose(raw.slice(start, end + 1))
  if (data === null) return { ok: false, error: 'the model reply is not valid JSON' }
  const screens = {}
  for (const [id, value] of Object.entries(data.screens ?? {})) screens[id] = clip(value, 2)
  return { ok: true, asked: clip(data.asked, 3), screens }
}

export function runCommand(command, input, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn('sh', ['-c', command], { detached: true, stdio: ['pipe', 'pipe', 'pipe'] })
    let out = ''
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }
    const timer = setTimeout(() => {
      try {
        process.kill(-child.pid, 'SIGKILL')
      } catch {
        child.kill('SIGKILL')
      }
      finish({ ok: false, error: `timeout after ${Math.round(timeoutMs / 1000)} s` })
    }, timeoutMs)
    child.stdout.on('data', (chunk) => {
      out += chunk
    })
    child.stderr.resume()
    child.stdin.on('error', () => undefined)
    child.once('error', (error) => finish({ ok: false, error: error.message }))
    child.once('close', (code) => finish(code === 0 ? { ok: true, out } : { ok: false, error: `command exited with ${code}` }))
    child.stdin.end(input)
  })
}

export async function describeScreens({ request, screens, outDir, env = process.env, timeoutMs = TEXT_TIMEOUT_MS }) {
  if (screens.length === 0) return { ok: false, error: 'no screens were captured' }
  const command = env[CLAUDE_COMMAND_ENV] || defaultCommand(outDir)
  const result = await runCommand(command, buildPrompt(request, screens), timeoutMs)
  if (!result.ok) return result
  const parsed = parseReply(result.out)
  if (!parsed.ok) fs.writeFileSync(path.join(outDir, 'model-reply.log'), result.out)
  return parsed
}
