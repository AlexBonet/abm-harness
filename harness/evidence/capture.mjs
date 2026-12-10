import path from 'node:path'
import { pickPort } from './capture-lib.mjs'
import { build, prepareBase, serve } from './site.mjs'
import { shootAll } from './shoot.mjs'

export async function captureSide({ side, project, ref, entries, outDir, playwright }) {
  const logFile = path.join(outDir, `build-${side}.log`)
  const blockedLog = path.join(outDir, 'blocked-requests.log')
  let server = null
  try {
    const dir = side === 'before' ? await prepareBase(project, ref, logFile) : project
    build(dir, logFile)
    server = await serve(dir, await pickPort(), logFile)
    return await shootAll({ playwright, url: server.url, entries, outDir, side, blockedLog })
  } catch (error) {
    const message = String(error.message).split('\n')[0]
    return Object.fromEntries(entries.map((entry) => [entry.id, { error: message }]))
  } finally {
    if (server) await server.stop()
  }
}
