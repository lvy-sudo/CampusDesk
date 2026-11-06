import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import type { AppData, ModuleKey, Note, ScheduleData, Todo } from '../../shared/types'
import { Dashboard } from './components/Dashboard'
import { TitleBar } from './components/TitleBar'
import { loadAppData, saveAppData } from './lib/storage'
import { NotesView } from './views/NotesView'
import { ScheduleView } from './views/ScheduleView'
import { TodayView } from './views/TodayView'
import { TodoView } from './views/TodoView'

interface RevealState {
  module: ModuleKey
  left: number
  top: number
  right: number
  bottom: number
  scale: number
  originX: number
  originY: number
}

const HASH_BY_MODULE: Record<ModuleKey, string> = {
  schedule: '#/schedule',
  todos: '#/todo',
  notes: '#/notes',
  today: '#/today'
}

const MODULE_BY_HASH: Record<string, ModuleKey> = {
  '/schedule': 'schedule',
  '/todo': 'todos',
  '/notes': 'notes',
  '/today': 'today'
}

const MODULE_SELECTORS: Record<ModuleKey, string> = {
  schedule: '.schedule-card',
  todos: '.todo-card',
  notes: '.notes-card',
  today: '.today-card'
}

function moduleFromCurrentHash(): ModuleKey | null {
  const hash = window.location.hash.slice(1)
  return MODULE_BY_HASH[hash] ?? null
}

function replacePageHash(module: ModuleKey | null): void {
  const suffix = module ? HASH_BY_MODULE[module] : ''
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${suffix}`)
}

function getModuleOriginRect(module: ModuleKey): DOMRect {
  const element = document.querySelector<HTMLElement>(MODULE_SELECTORS[module])
  if (element) return element.getBoundingClientRect()

  // 页面尚未渲染出卡片时使用归一化位置，保证外部导航仍能打开详情页。
  return new DOMRect(
    window.innerWidth * 0.25,
    window.innerHeight * 0.22,
    window.innerWidth * 0.25,
    window.innerHeight * 0.3
  )
}

function App(): JSX.Element {
  const [data, setData] = useState<AppData | null>(null)
  const [loadingError, setLoadingError] = useState('')
  const [now, setNow] = useState(() => new Date())
  const [activeModule, setActiveModule] = useState<ModuleKey | null>(null)
  const [reveal, setReveal] = useState<RevealState | null>(null)
  const [closing, setClosing] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | null>(null)
  const closeTimer = useRef<number | null>(null)
  const hasLoaded = useRef(false)

  const notify = useCallback((message: string): void => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  useEffect(() => {
    let cancelled = false
    loadAppData()
      .then((loaded) => {
        if (!cancelled) {
          setData(loaded)
          hasLoaded.current = true
        }
      })
      .catch((error: unknown) => {
        console.error(error)
        if (!cancelled) setLoadingError('本地数据暂时无法读取，请重新启动应用。')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!data || !hasLoaded.current) return
    const timer = window.setTimeout(() => {
      saveAppData(data).catch((error: unknown) => {
        console.error(error)
        notify('保存失败，请检查本地数据目录。')
      })
    }, 220)
    return () => window.clearTimeout(timer)
  }, [data, notify])

  const openModule = useCallback((module: ModuleKey, rect: DOMRect): void => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    // 用户从主页点击模块时同步 URL hash，便于悬浮窗与主窗口使用同一套导航状态。
    replacePageHash(module)
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const originX = ((rect.left + rect.width / 2) / viewportWidth) * 100
    const originY = ((rect.top + rect.height / 2) / viewportHeight) * 100
    setReveal({
      module,
      left: rect.left,
      top: rect.top,
      right: Math.max(0, viewportWidth - rect.right),
      bottom: Math.max(0, viewportHeight - rect.bottom),
      scale: Math.min(1, Math.max(rect.width / viewportWidth, rect.height / viewportHeight)),
      originX,
      originY
    })
    setClosing(false)
    setActiveModule(module)
  }, [])

  const closeModule = useCallback((): void => {
    if (!activeModule) return
    replacePageHash(null)
    setClosing(true)
    closeTimer.current = window.setTimeout(() => {
      setActiveModule(null)
      setClosing(false)
      setReveal(null)
    }, 560)
  }, [activeModule])

  // 监听主进程写入的 hash 路由，让悬浮窗可以打开或切换主窗口模块。
  useEffect(() => {
    if (!data) return undefined

    const openFromHash = (): void => {
      const module = moduleFromCurrentHash()
      if (!module || activeModule === module) return

      if (closeTimer.current) window.clearTimeout(closeTimer.current)
      const rect = getModuleOriginRect(module)
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      setReveal({
        module,
        left: rect.left,
        top: rect.top,
        right: Math.max(0, viewportWidth - rect.right),
        bottom: Math.max(0, viewportHeight - rect.bottom),
        scale: Math.min(1, Math.max(rect.width / viewportWidth, rect.height / viewportHeight)),
        originX: ((rect.left + rect.width / 2) / viewportWidth) * 100,
        originY: ((rect.top + rect.height / 2) / viewportHeight) * 100
      })
      setClosing(false)
      setActiveModule(module)
    }

    const handleHashChange = (): void => {
      window.requestAnimationFrame(openFromHash)
    }

    window.addEventListener('hashchange', handleHashChange)
    openFromHash()
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [activeModule, data])

  // 悬浮窗保存快速笔记后，主窗口无需重新加载即可刷新笔记列表。
  useEffect(() => {
    const api = window.campusDesk
    if (!api?.onNotesUpdated) return undefined

    return api.onNotesUpdated((notes) => {
      setData((current) => (current ? { ...current, notes } : current))
      notify('快速笔记已同步到学习笔记')
    })
  }, [notify])

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || !activeModule) return
      if (document.querySelector('.modal-backdrop')) return
      closeModule()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [activeModule, closeModule])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
    }
  }, [])

  const updateSchedule = useCallback((schedule: ScheduleData): void => {
    setData((current) => (current ? { ...current, schedule } : current))
  }, [])

  const updateTodos = useCallback((todos: Todo[]): void => {
    setData((current) => (current ? { ...current, todos } : current))
  }, [])

  const updateNotes = useCallback((notes: Note[]): void => {
    setData((current) => (current ? { ...current, notes } : current))
  }, [])

  const renderDetail = (): JSX.Element | null => {
    if (!data || !activeModule) return null
    if (activeModule === 'schedule') {
      return (
        <ScheduleView
          schedule={data.schedule}
          now={now}
          onChange={updateSchedule}
          onBack={closeModule}
          notify={notify}
        />
      )
    }
    if (activeModule === 'todos') {
      return (
        <TodoView
          todos={data.todos}
          now={now}
          onChange={updateTodos}
          onBack={closeModule}
          notify={notify}
        />
      )
    }
    if (activeModule === 'notes') {
      return (
        <NotesView
          notes={data.notes}
          now={now}
          onChange={updateNotes}
          onBack={closeModule}
          notify={notify}
        />
      )
    }
    return <TodayView data={data} now={now} onBack={closeModule} />
  }

  const revealStyle = reveal
    ? ({
        '--reveal-left': `${reveal.left}px`,
        '--reveal-top': `${reveal.top}px`,
        '--reveal-right': `${reveal.right}px`,
        '--reveal-bottom': `${reveal.bottom}px`,
        '--reveal-scale': reveal.scale,
        '--reveal-origin-x': `${reveal.originX}%`,
        '--reveal-origin-y': `${reveal.originY}%`
      } as React.CSSProperties)
    : undefined

  return (
    <div className="app-shell">
      <TitleBar now={now} />

      {!data && !loadingError && (
        <div className="app-loading">
          <span className="loading-mark">C</span>
          <p>正在整理你的校园工作台…</p>
        </div>
      )}

      {loadingError && (
        <div className="app-loading app-error">
          <span className="loading-mark">!</span>
          <h2>没有成功打开本地数据</h2>
          <p>{loadingError}</p>
        </div>
      )}

      {data && (
        <Dashboard data={data} now={now} onOpen={openModule} />
      )}

      {data && activeModule && reveal && (
        <div
          className={`detail-reveal-layer reveal-${reveal.module} ${closing ? 'is-closing' : ''}`}
          style={revealStyle}
          aria-live="polite"
        >
          <div className="detail-reveal-content">{renderDetail()}</div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
