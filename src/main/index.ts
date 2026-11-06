import { app, BrowserWindow, ipcMain, screen, type Rectangle } from 'electron'
import { join } from 'node:path'
import { promises as fs, readFileSync, writeFileSync } from 'node:fs'
import { createDefaultData } from '../shared/defaultData'
import { isAppData, isNoteList, isScheduleData, isTodoList } from '../shared/dataValidation'
import type { AppData, MainPageKey, Note, ScheduleData, Todo } from '../shared/types'

let mainWindow: BrowserWindow | null = null
let floatWindow: BrowserWindow | null = null
let writeQueue: Promise<void> = Promise.resolve()
let cachedData: AppData | null = null
let initializationPromise: Promise<AppData> | null = null

// 悬浮窗使用固定尺寸和位置，动画期间只改变 x 坐标。
let floatDisplayBounds: Rectangle | null = null
let floatExpanded = false
let floatAnimationTimer: NodeJS.Timeout | null = null
let floatLeaveTimer: NodeJS.Timeout | null = null
let cursorMonitor: NodeJS.Timeout | null = null
let edgeHoverArmed = true

const FLOAT_HANDLE_WIDTH = 10
const FLOAT_ANIMATION_DURATION = 300
const FLOAT_AUTO_COLLAPSE_DELAY = 2_000

const PAGE_ROUTES: Record<MainPageKey, string> = {
  schedule: '#/schedule',
  todo: '#/todo',
  notes: '#/notes',
  today: '#/today'
}

const MAIN_PAGE_KEYS: MainPageKey[] = ['schedule', 'todo', 'notes', 'today']

function getDataDirectory(): string {
  return join(app.getPath('userData'), 'data')
}

function getDataPaths(): {
  schedule: string
  todos: string
  notes: string
  legacy: string
} {
  const directory = getDataDirectory()
  return {
    schedule: join(directory, 'schedule.json'),
    todos: join(directory, 'todos.json'),
    notes: join(directory, 'notes.json'),
    legacy: join(directory, 'campusdesk.json')
  }
}

async function readJsonFile(file: string): Promise<unknown | undefined> {
  try {
    const raw = await fs.readFile(file, 'utf8')
    return JSON.parse(raw) as unknown
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code !== 'ENOENT') {
      console.error(`Unable to read ${file}:`, error)
    }
    return undefined
  }
}

async function backupInvalidFile(file: string): Promise<void> {
  try {
    await fs.copyFile(file, `${file}.invalid-${Date.now()}`)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code !== 'ENOENT') console.error(`Unable to back up ${file}:`, error)
  }
}

async function readSplitData(): Promise<{
  schedule?: ScheduleData
  todos?: Todo[]
  notes?: Note[]
}> {
  const paths = getDataPaths()
  const [scheduleValue, todosValue, notesValue] = await Promise.all([
    readJsonFile(paths.schedule),
    readJsonFile(paths.todos),
    readJsonFile(paths.notes)
  ])

  if (scheduleValue !== undefined && !isScheduleData(scheduleValue)) {
    await backupInvalidFile(paths.schedule)
  }
  if (todosValue !== undefined && !isTodoList(todosValue)) {
    await backupInvalidFile(paths.todos)
  }
  if (notesValue !== undefined && !isNoteList(notesValue)) {
    await backupInvalidFile(paths.notes)
  }

  return {
    schedule: isScheduleData(scheduleValue) ? scheduleValue : undefined,
    todos: isTodoList(todosValue) ? todosValue : undefined,
    notes: isNoteList(notesValue) ? notesValue : undefined
  }
}

async function readLegacyData(): Promise<AppData | undefined> {
  const legacyFile = getDataPaths().legacy
  const value = await readJsonFile(legacyFile)
  if (value === undefined) return undefined
  if (isAppData(value)) return value

  await backupInvalidFile(legacyFile)
  return undefined
}

async function writeSplitData(data: AppData): Promise<void> {
  const paths = getDataPaths()
  await fs.mkdir(getDataDirectory(), { recursive: true })
  await Promise.all([
    fs.writeFile(paths.schedule, `${JSON.stringify(data.schedule, null, 2)}\n`, 'utf8'),
    fs.writeFile(paths.todos, `${JSON.stringify(data.todos, null, 2)}\n`, 'utf8'),
    fs.writeFile(paths.notes, `${JSON.stringify(data.notes, null, 2)}\n`, 'utf8')
  ])
}

/**
 * 首次升级时把旧的 campusdesk.json 拆分到三个独立文件。
 * 已有拆分文件时优先使用拆分文件，避免覆盖用户当前数据。
 */
async function initializeDataFiles(): Promise<AppData> {
  await fs.mkdir(getDataDirectory(), { recursive: true })

  const [split, legacy] = await Promise.all([readSplitData(), readLegacyData()])
  const defaults = createDefaultData()
  const data: AppData = {
    version: 1,
    schedule: split.schedule ?? legacy?.schedule ?? defaults.schedule,
    todos: split.todos ?? legacy?.todos ?? defaults.todos,
    notes: split.notes ?? legacy?.notes ?? defaults.notes
  }

  await writeSplitData(data)
  cachedData = data
  return data
}

async function ensureDataFiles(): Promise<AppData> {
  if (cachedData) return cachedData

  if (!initializationPromise) {
    initializationPromise = initializeDataFiles().finally(() => {
      initializationPromise = null
    })
  }

  return initializationPromise
}

async function loadData(): Promise<AppData> {
  // 每次重新打开主窗口都从拆分文件读取，确保能拿到悬浮窗刚写入的笔记。
  const split = await readSplitData()
  if (split.schedule && split.todos && split.notes) {
    const data: AppData = {
      version: 1,
      schedule: split.schedule,
      todos: split.todos,
      notes: split.notes
    }
    cachedData = data
    return data
  }

  return ensureDataFiles()
}

async function writeData(data: AppData): Promise<void> {
  await writeSplitData(data)
  cachedData = data
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }
    return entities[character]
  })
}

function readNotesFromDisk(): Note[] {
  const value: unknown = JSON.parse(readFileSync(getDataPaths().notes, 'utf8'))
  if (!isNoteList(value)) throw new Error('notes.json 内容格式无效')
  return value
}

function createQuickNote(content: string): Note {
  const timestamp = new Date().toISOString()
  const title = content.length > 28 ? `${content.slice(0, 28)}…` : content
  return {
    id: `note-quick-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    content: `<p>${escapeHtml(content)}</p>`,
    createdAt: timestamp,
    updatedAt: timestamp
  }
}

function notifyMainWindowOfNotes(notes: Note[]): void {
  if (!mainWindow || mainWindow.isDestroyed()) return
  mainWindow.webContents.send('data:notes-updated', notes)
}

function normalizeMainPage(value: unknown): MainPageKey | null {
  return typeof value === 'string' && MAIN_PAGE_KEYS.includes(value as MainPageKey)
    ? (value as MainPageKey)
    : null
}

function waitForMainWindowLoad(window: BrowserWindow): Promise<void> {
  if (!window.webContents.isLoadingMainFrame()) return Promise.resolve()
  return new Promise((resolve) => {
    window.webContents.once('did-finish-load', () => resolve())
  })
}

async function openMainWindowAtPage(page: MainPageKey): Promise<void> {
  const existingWindow = mainWindow && !mainWindow.isDestroyed() ? mainWindow : null
  const window = existingWindow ?? createWindow(page)

  await waitForMainWindowLoad(window)

  if (window.isMinimized()) window.restore()
  window.show()
  window.focus()

  // 已加载的窗口通过 hash 触发主渲染进程中的路由监听。
  if (existingWindow) {
    await window.webContents.executeJavaScript(
      `window.location.hash = ${JSON.stringify(PAGE_ROUTES[page])}`,
      true
    )
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('data:load', async () => loadData())

  ipcMain.handle('data:save', async (_event, data: unknown) => {
    if (!isAppData(data)) {
      throw new Error('Invalid CampusDesk data payload')
    }

    writeQueue = writeQueue.catch(() => undefined).then(() => writeData(data))
    await writeQueue
    return { success: true }
  })

  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize()
  })

  ipcMain.handle('window:toggle-maximize', () => {
    if (!mainWindow) return
    if (mainWindow.isMaximized()) mainWindow.unmaximize()
    else mainWindow.maximize()
  })

  ipcMain.handle('window:close', () => {
    mainWindow?.close()
  })

  // 悬浮窗按钮请求主窗口聚焦并切换页面。
  ipcMain.handle('open-main-page', async (_event, pageValue: unknown) => {
    const page = normalizeMainPage(pageValue)
    if (!page) return { success: false }

    try {
      await openMainWindowAtPage(page)
      return { success: true }
    } catch (error) {
      console.error('Unable to open main page:', error)
      return { success: false }
    }
  })

  ipcMain.handle('save-quick-note', async (_event, contentValue: unknown) => {
    if (typeof contentValue !== 'string') {
      throw new Error('快速笔记内容必须是文本')
    }

    const content = contentValue.trim()
    if (!content) throw new Error('请输入快速笔记内容')
    if (content.length > 4_000) throw new Error('快速笔记不能超过 4000 个字符')

    let savedNote: Note | null = null
    writeQueue = writeQueue.catch(() => undefined).then(async () => {
      await ensureDataFiles()
      const notes = readNotesFromDisk()
      savedNote = createQuickNote(content)
      const updatedNotes = [savedNote, ...notes]
      // 需求要求悬浮窗直接通过同步文件写入追加笔记。
      writeFileSync(
        getDataPaths().notes,
        `${JSON.stringify(updatedNotes, null, 2)}\n`,
        'utf8'
      )
      cachedData = cachedData ? { ...cachedData, notes: updatedNotes } : cachedData
      notifyMainWindowOfNotes(updatedNotes)
    })
    await writeQueue

    if (!savedNote) throw new Error('快速笔记保存失败')
    return { success: true, note: savedNote }
  })

  ipcMain.handle('toggle-widget', () => {
    setFloatExpanded(!floatExpanded)
    return { expanded: floatExpanded }
  })
}

function createWindow(initialPage?: MainPageKey): BrowserWindow {
  if (mainWindow && !mainWindow.isDestroyed()) return mainWindow

  mainWindow = new BrowserWindow({
    width: 1500,
    height: 940,
    minWidth: 1120,
    minHeight: 760,
    show: false,
    frame: false,
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.on('maximize', () => mainWindow?.webContents.send('window:maximized', true))
  mainWindow.on('unmaximize', () => mainWindow?.webContents.send('window:maximized', false))
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  mainWindow.once('ready-to-show', () => {
    if (process.env.CAMPUS_DESK_SMOKE_TEST === '1') {
      console.log('CAMPUS_DESK_READY')
      setTimeout(() => app.quit(), 1200)
      return
    }
    mainWindow?.show()
  })

  const hash = initialPage ? PAGE_ROUTES[initialPage] : undefined
  if (process.env.ELECTRON_RENDERER_URL) {
    const baseUrl = process.env.ELECTRON_RENDERER_URL.replace(/\/$/, '')
    void mainWindow.loadURL(`${baseUrl}/renderer/index.html${hash ?? ''}`)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/renderer/index.html'), hash ? { hash } : undefined)
  }

  return mainWindow
}

function getFloatGeometry(): {
  width: number
  height: number
  y: number
  expandedX: number
  collapsedX: number
} {
  const display = screen.getPrimaryDisplay()
  floatDisplayBounds = display.bounds
  const width = Math.round(display.bounds.width / 4)
  return {
    width,
    height: display.bounds.height,
    y: display.bounds.y,
    expandedX: display.bounds.x + display.bounds.width - width,
    collapsedX: display.bounds.x + display.bounds.width - FLOAT_HANDLE_WIDTH
  }
}

function sendFloatExpandedState(): void {
  if (!floatWindow || floatWindow.isDestroyed()) return
  floatWindow.webContents.send('widget:expanded-changed', floatExpanded)
}

function animateFloatWindowTo(targetX: number): void {
  if (!floatWindow || floatWindow.isDestroyed() || !floatDisplayBounds) return
  if (floatAnimationTimer) clearInterval(floatAnimationTimer)

  const startX = floatWindow.getBounds().x
  const windowY = floatDisplayBounds.y
  const startedAt = Date.now()

  floatAnimationTimer = setInterval(() => {
    if (!floatWindow || floatWindow.isDestroyed()) {
      if (floatAnimationTimer) clearInterval(floatAnimationTimer)
      floatAnimationTimer = null
      return
    }

    const progress = Math.min(1, (Date.now() - startedAt) / FLOAT_ANIMATION_DURATION)
    // easeOutCubic 让窗口靠近屏幕边缘时更自然。
    const eased = 1 - Math.pow(1 - progress, 3)
    const nextX = Math.round(startX + (targetX - startX) * eased)
    floatWindow.setPosition(nextX, windowY, false)

    if (progress >= 1) {
      if (floatAnimationTimer) clearInterval(floatAnimationTimer)
      floatAnimationTimer = null
    }
  }, 16)
}

function setFloatExpanded(expanded: boolean): void {
  if (!floatWindow || floatWindow.isDestroyed() || floatExpanded === expanded) return
  if (!floatDisplayBounds) getFloatGeometry()

  floatExpanded = expanded
  if (expanded) {
    if (floatLeaveTimer) clearTimeout(floatLeaveTimer)
    floatLeaveTimer = null
    // 展开后关闭鼠标穿透，让模块按钮和快速笔记输入框都可点击。
    floatWindow.setIgnoreMouseEvents(false)
  } else {
    if (floatLeaveTimer) clearTimeout(floatLeaveTimer)
    floatLeaveTimer = null
    // 收起后恢复完全鼠标穿透，避免遮挡右侧其他应用。
    floatWindow.setIgnoreMouseEvents(true, { forward: true })
    edgeHoverArmed = false
  }

  const geometry = getFloatGeometry()
  animateFloatWindowTo(expanded ? geometry.expandedX : geometry.collapsedX)
  sendFloatExpandedState()
}

function startCursorMonitor(): void {
  if (cursorMonitor) return

  cursorMonitor = setInterval(() => {
    if (!floatWindow || floatWindow.isDestroyed() || !floatDisplayBounds) return

    const point = screen.getCursorScreenPoint()
    const rightEdge = floatDisplayBounds.x + floatDisplayBounds.width
    const inDisplayVertically =
      point.y >= floatDisplayBounds.y && point.y < floatDisplayBounds.y + floatDisplayBounds.height
    const inHandleZone =
      inDisplayVertically && point.x >= rightEdge - FLOAT_HANDLE_WIDTH && point.x <= rightEdge

    if (!floatExpanded) {
      // 鼠标离开右侧手柄后重新布防，避免收起瞬间又被同一次悬停展开。
      if (!inHandleZone) {
        edgeHoverArmed = true
      } else if (edgeHoverArmed) {
        edgeHoverArmed = false
        setFloatExpanded(true)
      }
      return
    }

    const bounds = floatWindow.getBounds()
    const insideWindow =
      point.x >= bounds.x &&
      point.x < bounds.x + bounds.width &&
      point.y >= bounds.y &&
      point.y < bounds.y + bounds.height

    if (insideWindow) {
      if (floatLeaveTimer) clearTimeout(floatLeaveTimer)
      floatLeaveTimer = null
      return
    }

    // 鼠标离开整个悬浮窗超过 2 秒后自动收起。
    if (!floatLeaveTimer) {
      floatLeaveTimer = setTimeout(() => {
        floatLeaveTimer = null
        setFloatExpanded(false)
      }, FLOAT_AUTO_COLLAPSE_DELAY)
    }
  }, 80)
}

function createFloatWindow(): void {
  if (floatWindow && !floatWindow.isDestroyed()) return

  const geometry = getFloatGeometry()
  floatExpanded = false
  edgeHoverArmed = true

  floatWindow = new BrowserWindow({
    width: geometry.width,
    height: geometry.height,
    x: geometry.collapsedX,
    y: geometry.y,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    hasShadow: false,
    // Windows 11 上额外启用系统 Acrylic；CSS backdrop-filter 仍作为主要实现。
    backgroundMaterial: process.platform === 'win32' ? 'acrylic' : undefined,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  floatWindow.setIgnoreMouseEvents(true, { forward: true })
  floatWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  // 页面加载完成后再补发一次状态，避免启动瞬间悬停展开时箭头方向不同步。
  floatWindow.webContents.on('did-finish-load', () => {
    setTimeout(sendFloatExpandedState, 100)
  })
  floatWindow.on('closed', () => {
    floatWindow = null
  })

  floatWindow.once('ready-to-show', () => {
    if (!floatWindow || floatWindow.isDestroyed()) return
    if (process.env.CAMPUS_DESK_SMOKE_TEST !== '1') floatWindow.showInactive()
    sendFloatExpandedState()
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    const baseUrl = process.env.ELECTRON_RENDERER_URL.replace(/\/$/, '')
    void floatWindow.loadURL(`${baseUrl}/widget/index.html`)
  } else {
    void floatWindow.loadFile(join(__dirname, '../renderer/widget/index.html'))
  }

  startCursorMonitor()
}

const hasSingleInstanceLock = app.requestSingleInstanceLock()

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const window = mainWindow && !mainWindow.isDestroyed() ? mainWindow : createWindow()
    if (window.isMinimized()) window.restore()
    window.show()
    window.focus()
  })

  app.whenReady().then(() => {
    app.setAppUserModelId('com.campusdesk.app')
    registerIpcHandlers()
    createWindow()
    // 主窗口创建后立即创建悬浮窗。
    createFloatWindow()

    app.on('activate', () => {
      if (!mainWindow || mainWindow.isDestroyed()) createWindow()
    })
  })

  app.on('before-quit', () => {
    if (floatAnimationTimer) clearInterval(floatAnimationTimer)
    if (floatLeaveTimer) clearTimeout(floatLeaveTimer)
    if (cursorMonitor) clearInterval(cursorMonitor)
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
