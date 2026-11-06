import { BookOpen, Check, CheckCircle2, Clock3, MapPin, Sun, UserRound } from 'lucide-react'
import type { AppData } from '../../../shared/types'
import { DetailHeader } from '../components/DetailHeader'
import {
  formatChineseDate,
  formatLongDate,
  getDayIndex,
  getDeadlineMeta,
  minutesFromTime,
  toDateKey
} from '../lib/date'

interface TodayViewProps {
  data: AppData
  now: Date
  onBack: () => void
}

export function TodayView({ data, now, onBack }: TodayViewProps): JSX.Element {
  const todayKey = toDateKey(now)
  const todayIndex = getDayIndex(now)
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const todayCourses = data.schedule.courses
    .filter((course) => course.day === todayIndex)
    .sort((first, second) => first.period - second.period)
  const todayTodos = data.todos
    .filter((todo) => todo.dueDate === todayKey)
    .sort((first, second) => Number(first.completed) - Number(second.completed))
  const overdueTodos = data.todos
    .filter((todo) => !todo.completed && todo.dueDate < todayKey)
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate))
  const firstUpcoming = todayCourses.find((course) => {
    const period = data.schedule.periodTimes.find((item) => item.period === course.period)
    return period ? minutesFromTime(period.start) > nowMinutes : false
  })
  const weekdayName = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][now.getDay()]
  const pendingToday = todayTodos.filter((todo) => !todo.completed).length

  return (
    <div className="detail-page today-detail">
      <DetailHeader
        eyebrow="TODAY VIEW"
        title="今日视图"
        description="课程与待办自动汇总，仅供查看。"
        onBack={onBack}
      />

      <section className="detail-canvas today-detail-canvas">
        <div className="today-detail-hero">
          <div className="today-detail-date">
            <span>{formatChineseDate(now)}</span>
            <strong>{String(now.getDate()).padStart(2, '0')}</strong>
            <em>{weekdayName}</em>
          </div>
          <div className="today-detail-greeting">
            <p className="eyebrow">MAKE SPACE FOR TODAY</p>
            <h2>{pendingToday > 0 ? `今天还有 ${pendingToday} 项待办。` : '今天的待办都完成了。'}</h2>
            <p>{formatLongDate(now)} · 有 {todayCourses.length} 节课程，保持自己的节奏。</p>
            <div className="today-detail-chips">
              <span><BookOpen size={14} />{todayCourses.length} 节课程</span>
              <span><CheckCircle2 size={14} />{todayTodos.filter((todo) => todo.completed).length} 项完成</span>
              <span className={overdueTodos.length ? 'is-warning' : ''}><Clock3 size={14} />{overdueTodos.length} 项逾期</span>
            </div>
          </div>
          <div className="today-sun" aria-hidden="true">
            <Sun size={94} strokeWidth={1.1} />
          </div>
        </div>

        <div className="today-detail-columns">
          <section className="today-detail-block course-timeline-block">
            <header className="detail-block-heading">
              <div>
                <span className="section-kicker">SCHEDULE</span>
                <h2>今日课程</h2>
              </div>
              <span className="count-badge">{todayCourses.length}</span>
            </header>

            {todayCourses.length === 0 ? (
              <div className="detail-empty-state">
                <BookOpen size={24} />
                <h3>今天没有课程</h3>
                <p>可以安排一段不被打扰的自习时间。</p>
              </div>
            ) : (
              <div className="course-timeline">
                {todayCourses.map((course) => {
                  const period = data.schedule.periodTimes.find((item) => item.period === course.period)
                  const isCurrent = period
                    ? nowMinutes >= minutesFromTime(period.start) && nowMinutes <= minutesFromTime(period.end)
                    : false
                  const isNext = firstUpcoming?.id === course.id
                  return (
                    <article className={`timeline-item ${isCurrent ? 'is-current' : ''}`} key={course.id}>
                      <div className="timeline-time">
                        <strong>{period?.start ?? `第${course.period}节`}</strong>
                        <span>{period?.end ?? ''}</span>
                      </div>
                      <span className="timeline-line"><i /></span>
                      <div className="timeline-card">
                        <div className="timeline-card-top">
                          <h3>{course.name}</h3>
                          {isCurrent && <span className="status-pill status-current">进行中</span>}
                          {!isCurrent && isNext && <span className="status-pill status-next">下一节</span>}
                        </div>
                        <div className="course-meta-row">
                          {course.room && <span><MapPin size={13} />{course.room}</span>}
                          {course.teacher && <span><UserRound size={13} />{course.teacher}</span>}
                          <span><Clock3 size={13} />第 {course.period} 节</span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          <section className="today-detail-block task-summary-block">
            <header className="detail-block-heading">
              <div>
                <span className="section-kicker">TO-DO</span>
                <h2>今日到期</h2>
              </div>
              <span className="count-badge">{todayTodos.length}</span>
            </header>

            {todayTodos.length === 0 ? (
              <div className="detail-empty-state compact">
                <CheckCircle2 size={24} />
                <h3>今天没有到期的待办</h3>
                <p>保持清爽，专注眼前的事。</p>
              </div>
            ) : (
              <div className="today-detail-task-list">
                {todayTodos.map((todo) => {
                  const deadline = getDeadlineMeta(todo.dueDate, now, todo.completed)
                  return (
                    <article className={`today-detail-task ${todo.completed ? 'is-complete' : ''}`} key={todo.id}>
                      <span className={`readonly-check ${todo.completed ? 'is-checked' : ''}`}>
                        {todo.completed && <Check size={12} />}
                      </span>
                      <div>
                        <h3>{todo.title}</h3>
                        {todo.description && <p>{todo.description}</p>}
                        <span className={`deadline-text deadline-${deadline.tone}`}>{deadline.label}</span>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}

            {overdueTodos.length > 0 && (
              <div className="overdue-section">
                <div className="overdue-heading">
                  <span>已经逾期</span>
                  <b>{overdueTodos.length}</b>
                </div>
                {overdueTodos.slice(0, 3).map((todo) => {
                  const deadline = getDeadlineMeta(todo.dueDate, now)
                  return (
                    <div className="overdue-row" key={todo.id}>
                      <span />
                      <strong>{todo.title}</strong>
                      <small>{deadline.label}</small>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </section>
    </div>
  )
}
