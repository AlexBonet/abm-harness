import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from './args.mjs'
import { captureSide } from './capture.mjs'
import { installSignalCleanup, runCleanup } from './cleanup.mjs'
import { readConfig } from './config.mjs'
import { loadMap } from './featuremap.mjs'
import { hasUncommitted, isIgnored, shortCommit } from './git.mjs'
import { assemble } from './page.mjs'
import { slugOf, today } from './naming.mjs'
import { loadPlaywright } from './shoot.mjs'
import { describeScreens } from './text.mjs'

const stop = (message, code = 2) => {
  console.error(message)
  return code
}

function plan(opts, config) {
  const project = path.resolve(opts.project)
  if (!opts.request || !fs.existsSync(opts.request)) return { error: 'evidence: --request <file> is required and must exist' }
  if (!config.map) return { error: 'evidence: evidence_map is not set in .abmh/harness.yaml' }
  const loaded = loadMap(path.resolve(project, config.map))
  if (loaded.errors) return { error: loaded.errors.map((line) => `evidence: ${line}`).join('\n') }
  const unknown = (opts.only ?? []).filter((id) => !loaded.entries.some((entry) => entry.id === id))
  if (unknown.length > 0) return { error: `evidence: --only names unknown ids: ${unknown.join(', ')}` }
  const base = shortCommit(project, config.base)
  if (base === null) return { error: `evidence: base ref ${config.base} does not exist in this repository` }
  const entries = loaded.entries.filter((entry) => !opts.only || opts.only.includes(entry.id))
  const outDir = path.join(project, 'out/evidence', `${today()}-${slugOf(opts.request)}`)
  if (!isIgnored(project, path.relative(project, path.join(outDir, 'index.html')))) return { error: 'evidence: out/evidence is not git-ignored; add out/ to .gitignore first' }
  return { project, entries, outDir, base, request: fs.readFileSync(opts.request, 'utf8').trim() }
}

async function build(opts, config, setup) {
  const { project, entries, outDir } = setup
  const playwright = loadPlaywright(project)
  fs.mkdirSync(outDir, { recursive: true })
  for (const name of fs.readdirSync(outDir)) if (name.endsWith('.log')) fs.writeFileSync(path.join(outDir, name), '')
  const targets = entries.filter((entry) => entry.capture)
  const before = targets.length > 0 ? await captureSide({ side: 'before', project, ref: config.base, entries: targets, outDir, playwright }) : {}
  const after = targets.length > 0 ? await captureSide({ side: 'after', project, ref: config.base, entries: targets, outDir, playwright }) : {}
  const shown = entries.map((entry) => ({ ...entry, before: before[entry.id], after: after[entry.id] }))
  const captured = shown.filter((entry) => entry.after?.file).map((entry) => ({ id: entry.id, name: entry.name, file: path.join(outDir, entry.after.file) }))
  const text = opts.noText ? { skipped: true } : await describeScreens({ request: setup.request, screens: captured, outDir })
  const model = {
    request: setup.request,
    base: { ref: config.base, commit: setup.base },
    work: { commit: shortCommit(project, 'HEAD') ?? 'unknown', dirty: hasUncommitted(project) },
    entries: shown,
    text,
  }
  fs.writeFileSync(path.join(outDir, 'index.html'), assemble(model, outDir))
  console.log(path.join(outDir, 'index.html'))
}

export async function main(argv) {
  const opts = parseArgs(argv)
  if (opts.error) return stop(opts.error)
  const config = readConfig(path.resolve(opts.project))
  if (!config.enabled) {
    console.log('evidence: off (set evidence: on in .abmh/harness.yaml to use it)')
    return 0
  }
  const setup = plan(opts, config)
  if (setup.error) return stop(setup.error)
  installSignalCleanup()
  try {
    await build(opts, config, setup)
    return 0
  } catch (error) {
    return stop(error.message)
  } finally {
    await runCleanup()
  }
}

process.exitCode = await main(process.argv.slice(2))
