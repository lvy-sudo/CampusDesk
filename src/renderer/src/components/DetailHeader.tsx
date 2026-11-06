import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'

interface DetailHeaderProps {
  eyebrow: string
  title: string
  description: string
  onBack: () => void
  actions?: ReactNode
}

export function DetailHeader({ eyebrow, title, description, onBack, actions }: DetailHeaderProps): JSX.Element {
  return (
    <header className="detail-header">
      <div className="detail-heading">
        <button type="button" className="back-button" onClick={onBack}>
          <ChevronLeft size={18} />
          返回主页
        </button>
        <div className="detail-title-row">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p className="detail-description">{description}</p>
          </div>
          {actions && <div className="detail-actions">{actions}</div>}
        </div>
      </div>
    </header>
  )
}
