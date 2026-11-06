import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  CheckSquare2,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  NotebookPen,
  Save,
  SunMedium
} from 'lucide-react'

// 四个入口与主窗口的 hash 路由一一对应。
const moduleButtons = [
  { key: 'schedule', label: '我的课表', icon: CalendarDays, tone: 'blue' },
  { key: 'todo', label: '待办事项', icon: CheckSquare2, tone: 'coral' },
  { key: 'notes', label: '学习笔记', icon: NotebookPen, tone: 'amber' },
  { key: 'today', label: '今日视图', icon: SunMedium, tone: 'green' }
]

function App() {
  const [expanded, setExpanded] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState(null)
  const statusTimer = useRef(null)

  useEffect(() => {
    const api = window.campusDesk
    if (!api) return undefined

    // 主进程负责跳转，渲染层只同步箭头方向。
    const unsubscribe = api.onWidgetExpandedChange(setExpanded)
    return unsubscribe
  }, [])

  useEffect(() => {
    return () => {
      if (statusTimer.current) window.clearTimeout(statusTimer.current)
    }
  }, [])

  const showStatus = (type, text) => {
    setStatus({ type, text })
    if (statusTimer.current) window.clearTimeout(statusTimer.current)
    statusTimer.current = window.setTimeout(() => setStatus(null), 2600)
  }

  const toggleWidget = async () => {
    const api = window.campusDesk
    if (!api) return
    try {
      const result = await api.toggleWidget()
      setExpanded(result.expanded)
    } catch {
      showStatus('error', '暂时无法切换悬浮窗状态')
    }
  }

  const openMainPage = async (page) => {
    const api = window.campusDesk
    if (!api) {
      showStatus('error', '悬浮窗接口尚未连接')
      return
    }

    try {
      const result = await api.openMainPage(page)
      if (!result.success) showStatus('error', '无法打开主窗口页面')
    } catch {
      showStatus('error', '无法打开主窗口页面')
    }
  }

  const saveNote = async (event) => {
    event.preventDefault()
    const content = noteText.trim()
    if (!content || saving) return

    const api = window.campusDesk
    if (!api) {
      showStatus('error', '悬浮窗接口尚未连接')
      return
    }

    setSaving(true)
    try {
      await api.saveQuickNote(content)
      setNoteText('')
      showStatus('success', '快速笔记已保存')
    } catch {
      showStatus('error', '保存失败，请稍后重试')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={`widget-shell ${expanded ? 'is-expanded' : 'is-collapsed'}`}>
      <button
        type="button"
        className="widget-handle"
        onClick={toggleWidget}
        aria-label={expanded ? '收起悬浮窗' : '展开悬浮窗'}
        title={expanded ? '收起悬浮窗' : '展开悬浮窗'}
      >
        {expanded ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
      </button>

      <section className="widget-panel" aria-label="校园快速工作台">
        <div className="panel-glow" aria-hidden="true" />

        <header className="widget-heading">
          <span className="widget-eyebrow">校园工作台</span>
          <h1>快速访问</h1>
          <p>从这里继续今天的学习安排。</p>
        </header>

        <nav className="module-grid" aria-label="主窗口模块">
          {moduleButtons.map((item) => {
            const Icon = item.icon
            return (
              <button
                type="button"
                className={`module-button module-${item.tone}`}
                key={item.key}
                onClick={() => openMainPage(item.key)}
              >
                <span className="module-icon"><Icon size={20} /></span>
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="panel-divider" />

        <section className="quick-note-section">
          <div className="quick-note-heading">
            <div>
              <span className="widget-eyebrow">灵感收集</span>
              <h2>快速笔记</h2>
            </div>
            <NotebookPen size={18} aria-hidden="true" />
          </div>

          <form className="quick-note-form" onSubmit={saveNote}>
            <label className="sr-only" htmlFor="quick-note-input">快速笔记内容</label>
            <input
              id="quick-note-input"
              type="text"
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              placeholder="记下此刻的想法…"
              maxLength={4000}
              autoComplete="off"
            />
            <button type="submit" disabled={!noteText.trim() || saving}>
              {saving ? <LoaderCircle className="is-spinning" size={16} /> : <Save size={16} />}
              <span>{saving ? '保存中' : '保存'}</span>
            </button>
          </form>

          <div className="quick-note-hint">
            保存后会同步到“学习笔记”
          </div>

          {status && (
            <div className={`widget-status status-${status.type}`} role="status" aria-live="polite">
              {status.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              <span>{status.text}</span>
            </div>
          )}
        </section>
      </section>
    </div>
  )
}

export default App
