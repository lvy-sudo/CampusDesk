export function stripHtml(value: string): string {
  const container = document.createElement('div')
  container.innerHTML = value
  return (container.textContent ?? '').replace(/\s+/g, ' ').trim()
}

export function noteSummary(content: string, length = 90): string {
  const plain = stripHtml(content)
  if (!plain) return '还没有写下内容'
  return plain.length > length ? `${plain.slice(0, length)}…` : plain
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}
