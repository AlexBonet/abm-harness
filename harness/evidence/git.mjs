import { execFileSync, spawnSync } from 'node:child_process'

const run = (project, args) => execFileSync('git', ['-C', project, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

export const shortCommit = (project, ref) => {
  try {
    return run(project, ['rev-parse', '--short', '--verify', `${ref}^{commit}`])
  } catch {
    return null
  }
}

export const hasUncommitted = (project) => run(project, ['status', '--porcelain']) !== ''

export const isIgnored = (project, rel) => spawnSync('git', ['-C', project, 'check-ignore', '-q', rel]).status === 0
