import fs from 'node:fs'

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/
const isText = (value) => typeof value === 'string' && value.trim() !== ''

function checkEntry(entry, index, seen) {
  const label = isText(entry?.id) ? entry.id : `#${index + 1}`
  const problem = (field, what) => `entry ${label}: field ${field} ${what}`
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return [`entry ${label}: must be an object`]
  const errors = []
  if (!isText(entry.id) || !ID_PATTERN.test(entry.id)) errors.push(problem('id', 'must be lowercase letters, digits and dashes'))
  else if (seen.has(entry.id)) errors.push(problem('id', 'is repeated'))
  if (!isText(entry.name)) errors.push(problem('name', 'must be a non-empty text'))
  if (!isText(entry.path) || !entry.path.startsWith('/')) errors.push(problem('path', 'must be a text starting with /'))
  if (entry.waitFor !== undefined && !isText(entry.waitFor)) errors.push(problem('waitFor', 'must be a non-empty selector when present'))
  if (entry.tap !== undefined && !isText(entry.tap)) errors.push(problem('tap', 'must be a non-empty selector when present'))
  if (typeof entry.capture !== 'boolean') errors.push(problem('capture', 'must be true or false'))
  else if (entry.capture === false && !isText(entry.reason)) errors.push(problem('reason', 'is required when capture is false'))
  return errors
}

export function validateMap(data) {
  if (typeof data !== 'object' || data === null || !Array.isArray(data.entries)) return ['map: field entries must be a list']
  if (data.entries.length === 0) return ['map: field entries must not be empty']
  const seen = new Set()
  return data.entries.flatMap((entry, index) => {
    const errors = checkEntry(entry, index, seen)
    if (isText(entry?.id)) seen.add(entry.id)
    return errors
  })
}

export function loadMap(file) {
  let data
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    return { errors: [`map: cannot read ${file} (${error.message})`] }
  }
  const errors = validateMap(data)
  return errors.length > 0 ? { errors } : { entries: data.entries }
}
