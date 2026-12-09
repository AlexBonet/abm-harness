export function parseArgs(argv) {
  const opts = { project: null, request: null, only: null, noText: false }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--request') opts.request = argv[++i] ?? null
    else if (arg === '--only') opts.only = (argv[++i] ?? '').split(',').filter(Boolean)
    else if (arg === '--no-text') opts.noText = true
    else if (arg.startsWith('--')) return { error: `evidence: unknown option ${arg}` }
    else if (opts.project === null) opts.project = arg
    else return { error: `evidence: unexpected argument ${arg}` }
  }
  if (opts.project === null) return { error: 'usage: run.sh <project-dir> --request <file> [--only id,id] [--no-text]' }
  return opts
}
