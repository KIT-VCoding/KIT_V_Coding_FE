export function formatDateTime(isoText: string): string {
  const date = new Date(isoText)
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function getShiftScore(initialThought: string, finalThought: string): number {
  if (!initialThought || !finalThought) return 0

  const from = initialThought.trim()
  const to = finalThought.trim()
  if (!from || !to) return 0

  const fromTokens = new Set(from.split(/\s+/))
  const toTokens = new Set(to.split(/\s+/))
  let commonCount = 0

  fromTokens.forEach((token) => {
    if (toTokens.has(token)) commonCount += 1
  })

  const maxSize = Math.max(fromTokens.size, toTokens.size)
  const similarity = maxSize > 0 ? commonCount / maxSize : 0
  return Math.max(0, Math.round((1 - similarity) * 100))
}
