import { useEffect, useState } from 'react'
import { GraduationCap, Maximize2, Minimize2, Square, X } from 'lucide-react'

interface TitleBarProps {
  now: Date
}

export function TitleBar({ now }: TitleBarProps): JSX.Element {
  const [maximized, setMaximized] = useState(false)
  const desktop = Boolean(window.campusDesk)

  useEffect(() => {
    if (!window.campusDesk) return
    return window.campusDesk.onMaximizedChange(setMaximized)
  }, [])

  return (
    <header className="titlebar">
      <div className="titlebar-brand">
        <span className="brand-mark" aria-hidden="true">
          <GraduationCap size={18} strokeWidth={2.2} />
        </span>
        <span className="brand-name">CampusDesk</span>
        <span className="brand-divider" />
        <span className="brand-caption">校园工作台</span>
        <span className="brand-version">v{window.campusDesk?.appVersion ?? 'dev'}</span>
      </div>

      <div className="titlebar-drag" />

      <div className="titlebar-meta">
        <span className="local-badge">
          <span className="local-dot" />
          本地已同步
        </span>
        <time className="titlebar-clock">
          {now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
        </time>
      </div>

      {desktop && (
        <div className="window-controls">
          <button
            type="button"
            className="window-control"
            aria-label="最小化窗口"
            onClick={() => void window.campusDesk?.minimizeWindow()}
          >
            <Minimize2 size={15} />
          </button>
          <button
            type="button"
            className="window-control"
            aria-label={maximized ? '还原窗口' : '最大化窗口'}
            onClick={() => void window.campusDesk?.toggleMaximizeWindow()}
          >
            {maximized ? <Square size={12} /> : <Maximize2 size={13} />}
          </button>
          <button
            type="button"
            className="window-control window-control-close"
            aria-label="关闭窗口"
            onClick={() => void window.campusDesk?.closeWindow()}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </header>
  )
}
