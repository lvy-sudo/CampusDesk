export const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
export const WEEKDAY_SHORT_LABELS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

export function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDateKey(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function getDayIndex(date: Date): number {
  return (date.getDay() + 6) % 7
}

export function formatChineseDate(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

export function formatLongDate(date: Date): string {
  return `${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAY_LABELS[getDayIndex(date)]}`
}

export function formatMonthDay(date: Date): string {
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

export function getMonthCalendarLabel(date: Date): string {
  return `${date.getFullYear()} / ${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function daysBetween(fromKey: string, toKey: string): number {
  const from = parseDateKey(fromKey)
  const to = parseDateKey(toKey)
  const milliseconds = to.getTime() - from.getTime()
  return Math.round(milliseconds / 86_400_000)
}

export function getDeadlineMeta(dueDate: string, now: Date, completed = false): {
  label: string
  tone: 'overdue' | 'today' | 'soon' | 'normal' | 'done'
} {
  const todayKey = toDateKey(now)
  const difference = daysBetween(todayKey, dueDate)

  if (completed) {
    return { label: `${formatMonthDay(parseDateKey(dueDate))}截止`, tone: 'done' }
  }
  if (difference < 0) {
    return { label: `已逾期 ${Math.abs(difference)} 天`, tone: 'overdue' }
  }
  if (difference === 0) {
    return { label: '今天截止', tone: 'today' }
  }
  if (difference === 1) {
    return { label: '明天截止', tone: 'soon' }
  }
  return { label: `${formatMonthDay(parseDateKey(dueDate))}截止`, tone: 'normal' }
}

export function formatRelativeTime(iso: string, now: Date): string {
  const difference = now.getTime() - new Date(iso).getTime()
  if (difference < 60_000) return '刚刚'
  if (difference < 3_600_000) return `${Math.floor(difference / 60_000)} 分钟前`
  if (difference < 86_400_000) return `${Math.floor(difference / 3_600_000)} 小时前`
  if (difference < 172_800_000) return '昨天'
  return `${Math.floor(difference / 86_400_000)} 天前`
}

export function minutesFromTime(value: string): number {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}
