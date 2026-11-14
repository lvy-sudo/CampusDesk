export type ModuleKey = 'schedule' | 'todos' | 'notes' | 'today'

/** 悬浮窗可以打开的主窗口页面。 */
export type MainPageKey = 'schedule' | 'todo' | 'notes' | 'today'

export interface Course {
  id: string
  day: number
  period: number
  name: string
  teacher: string
  room: string
}

export interface PeriodTime {
  period: number
  start: string
  end: string
}

export interface ScheduleData {
  periodTimes: PeriodTime[]
  courses: Course[]
}

export interface Todo {
  id: string
  title: string
  description: string
  dueDate: string
  completed: boolean
  createdAt: string
}

export interface Note {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

export interface AppData {
  version: 1
  schedule: ScheduleData
  todos: Todo[]
  notes: Note[]
}

export interface CampusDeskApi {
  /** Current desktop app version. */
  appVersion: string
  loadData: () => Promise<AppData>
  saveData: (data: AppData) => Promise<{ success: boolean }>
  minimizeWindow: () => Promise<void>
  toggleMaximizeWindow: () => Promise<void>
  closeWindow: () => Promise<void>
  onMaximizedChange: (callback: (maximized: boolean) => void) => () => void
  /** 让主窗口聚焦并切换到指定模块。 */
  openMainPage: (page: MainPageKey) => Promise<{ success: boolean }>
  /** 将悬浮窗中的单行文本保存为一篇快速笔记。 */
  saveQuickNote: (content: string) => Promise<{ success: boolean; note: Note }>
  /** 切换悬浮窗展开或收起状态。 */
  toggleWidget: () => Promise<{ expanded: boolean }>
  /** 主窗口监听悬浮窗写入后的笔记列表。 */
  onNotesUpdated: (callback: (notes: Note[]) => void) => () => void
  /** 悬浮窗监听展开状态，用于同步手柄箭头方向。 */
  onWidgetExpandedChange: (callback: (expanded: boolean) => void) => () => void
}
