import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { archiveCommand, sameLockfile } from './capture-lib.mjs'
import { onCleanup } from './cleanup.mjs'

const exited = (child) => new Promise((resolve) => child.once('close', (code) => resolve(code)))
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function extractArchive(project, ref, dest) {
  const [command, args] = archiveCommand(project, ref)
  const packer = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
  const unpacker = spawn('tar', ['-x', '-C', dest], { stdio: ['pipe', 'ignore', 'pipe'] })
  packer.stdout.pipe(unpacker.stdin)
  const [packed, unpacked] = await Promise.all([exited(packer), exited(unpacker)])
  if (packed !== 0 || unpacked !== 0) throw new Error(`cannot export ${ref} with git archive`)
}

export function runLogged(command, args, cwd, logFile) {
  const fd = fs.openSync(logFile, 'a')
  const result = spawnSync(command, args, { cwd, stdio: ['ignore', fd, fd] })
  fs.closeSync(fd)
  return result.status
}

export async function prepareBase(project, ref, logFile) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'abmh-evidence-'))
  onCleanup(() => fs.rmSync(dir, { recursive: true, force: true }))
  await extractArchive(project, ref, dir)
  const env = path.join(project, '.env')
  if (fs.existsSync(env)) fs.copyFileSync(env, path.join(dir, '.env'))
  const modules = path.join(project, 'node_modules')
  if (sameLockfile(project, dir) && fs.existsSync(modules)) {
    fs.symlinkSync(modules, path.join(dir, 'node_modules'))
    onCleanup(() => fs.rmSync(path.join(dir, 'node_modules'), { force: true }))
  } else if (runLogged('pnpm', ['install', '--frozen-lockfile'], dir, logFile) !== 0) {
    throw new Error(`pnpm install failed for ${ref}, see ${path.basename(logFile)}`)
  }
  return dir
}

export function build(dir, logFile) {
  if (runLogged('pnpm', ['build'], dir, logFile) !== 0) throw new Error(`pnpm build failed, see ${path.basename(logFile)}`)
}

async function waitReady(port, limitMs) {
  const until = Date.now() + limitMs
  while (Date.now() < until) {
    try {
      await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) })
      return
    } catch {
      await sleep(300)
    }
  }
  throw new Error(`preview did not answer on port ${port}`)
}

export async function serve(dir, port, logFile) {
  const fd = fs.openSync(logFile, 'a')
  const child = spawn('pnpm', ['preview', '--host', '127.0.0.1', '--port', String(port)], { cwd: dir, detached: true, stdio: ['ignore', fd, fd] })
  fs.closeSync(fd)
  const closed = exited(child)
  const stop = async () => {
    for (const signal of ['SIGTERM', 'SIGKILL']) {
      try {
        process.kill(-child.pid, signal)
      } catch {
        return
      }
      if ((await Promise.race([closed, sleep(3000).then(() => 'late')])) !== 'late') return
    }
  }
  onCleanup(stop)
  try {
    await waitReady(port, 30000)
  } catch (error) {
    await stop()
    throw error
  }
  return { url: `http://127.0.0.1:${port}`, stop }
}
