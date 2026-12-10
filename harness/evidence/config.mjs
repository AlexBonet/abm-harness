import fs from 'node:fs'
import path from 'node:path'

const readKey = (text, key) => {
  const match = text.match(new RegExp(`^${key}:[ \\t]*(.*)$`, 'm'))
  if (!match) return ''
  return match[1].replace(/\s+#.*$/, '').trim().replace(/^(["'])(.*)\1$/, '$2')
}

export function readConfig(projectDir) {
  const file = path.join(projectDir, '.abmh/harness.yaml')
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r/g, '') : ''
  return {
    enabled: readKey(text, 'evidence') === 'on',
    map: readKey(text, 'evidence_map'),
    base: readKey(text, 'evidence_base') || 'staging',
  }
}
