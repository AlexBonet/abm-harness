import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'

const BLOCKED = /posthog|sentry|sponsor_events/i

export const isBlocked = (url) => BLOCKED.test(url)

export const archiveCommand = (project, ref) => ['git', ['-C', project, 'archive', '--format=tar', ref]]

export function pickPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

export function sameLockfile(left, right) {
  const a = path.join(left, 'pnpm-lock.yaml')
  const b = path.join(right, 'pnpm-lock.yaml')
  return fs.existsSync(a) && fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b))
}
