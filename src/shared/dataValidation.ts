import type { AppData, Course, Note, PeriodTime, ScheduleData, Todo } from './types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCourse(value: unknown): value is Course {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.day === 'number' &&
    typeof value.period === 'number' &&
    typeof value.name === 'string' &&
    typeof value.teacher === 'string' &&
    typeof value.room === 'string'
  )
}

function isPeriodTime(value: unknown): value is PeriodTime {
  if (!isRecord(value)) return false
  return (
    typeof value.period === 'number' &&
    typeof value.start === 'string' &&
    typeof value.end === 'string'
  )
}

function isTodo(value: unknown): value is Todo {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    typeof value.dueDate === 'string' &&
    typeof value.completed === 'boolean' &&
    typeof value.createdAt === 'string'
  )
}

function isNote(value: unknown): value is Note {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.content === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  )
}

/** 校验单独的课表文件内容。 */
export function isScheduleData(value: unknown): value is ScheduleData {
  if (!isRecord(value)) return false
  return (
    Array.isArray(value.courses) &&
    value.courses.every(isCourse) &&
    Array.isArray(value.periodTimes) &&
    value.periodTimes.every(isPeriodTime)
  )
}

/** 校验单独的待办文件内容。 */
export function isTodoList(value: unknown): value is Todo[] {
  return Array.isArray(value) && value.every(isTodo)
}

/** 校验单独的笔记文件内容。 */
export function isNoteList(value: unknown): value is Note[] {
  return Array.isArray(value) && value.every(isNote)
}

export function isAppData(value: unknown): value is AppData {
  if (!isRecord(value) || value.version !== 1) return false
  return isScheduleData(value.schedule) && isTodoList(value.todos) && isNoteList(value.notes)
}
