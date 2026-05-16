export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function realisticLatency(min = 50, max = 200): Promise<void> {
  return delay(min + Math.random() * (max - min))
}
