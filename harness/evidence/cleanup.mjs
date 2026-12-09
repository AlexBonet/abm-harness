const tasks = []

export const onCleanup = (task) => {
  tasks.push(task)
}

export async function runCleanup() {
  while (tasks.length > 0) {
    try {
      await tasks.pop()()
    } catch {
      continue
    }
  }
}

export function installSignalCleanup() {
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.once(signal, () => runCleanup().finally(() => process.exit(130)))
  }
}
