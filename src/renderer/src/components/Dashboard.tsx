import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckSquare2,
  Circle,
  Clock3,
  MapPin,
  NotebookPen,
  Sparkles
} from 'lucide-react'
import type { AppData, ModuleKey } from '../../../shared/types'
import {
  WEEKDAY_LABELS,
  WEEKDAY_SHORT_LABELS,
  formatLongDate,
  getDayIndex,
  getDeadlineMeta,
  getMonthCalendarLabel,
  minutesFromTime,
  toDateKey
} from '../lib/date'
import { noteSummary } from '../lib/text'

interface DashboardProps {
  data: AppData
  now: Date
  onOpen: (module: ModuleKey, origin: DOMRect) => void
}

function openFromEvent(
  module: ModuleKey,
  onOpen: DashboardProps['onOpen'],
  event: React.MouseEvent<HTMLElement>
): void {
  onOpen(module, event.currentTarget.getBoundingClientRect())
}

function openFromKeyboard(
  module: ModuleKey,
  onOpen: DashboardProps['onOpen'],
  event: React.KeyboardEvent<HTMLElement>
): void {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  onOpen(module, event.currentTarget.getBoundingClientRect())
}

export function Dashboard({ data, now, onOpen }: DashboardProps): JSX.Element {
  const todayKey = toDateKey(now)
  const todayIndex = getDayIndex(now)
  const todayCourses = data.schedule.courses
    .filter((course) => course.day === todayIndex)
    .sort((first, second) => first.period - second.period)
  const pendingTodos = data.todos
    .filter((todo) => !todo.completed)
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate))
  const todayTodos = data.todos.filter((todo) => todo.dueDate === todayKey)
  const recentNotes = [...data.notes].sort(
    (first, second) => new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime()
  )
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const nextCourse = todayCourses.find((course) => {
    const period = data.schedule.periodTimes.find((item) => item.period === course.period)
    return period ? minutesFromTime(period.end) >= nowMinutes : true
  })
  const weekdayName = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][now.getDay()]

  return (
    <main className="dashboard">
      <section className="dashboard-intro">
        <div>
          <p className="eyebrow">YOUR CAMPUS, IN ONE PLACE</p>
          <h1>把今天，安排得刚刚好。</h1>
        </div>
        <div className="intro-date">
          <span>{formatLongDate(now)}</span>
          <span className="intro-date-dot" />
          <span>{pendingTodos.length} 件待完成</span>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="dashboard-left" aria-label="个人学习模块">
          <button
            type="button"
            className="module-card schedule-card"
            onClick={(event) => openFromEvent('schedule', onOpen, event)}
            onKeyDown={(event) => openFromKeyboard('schedule', onOpen, event)}
          >
            <div className="card-heading">
              <span className="card-icon card-icon-blue">
                <CalendarDays size={20} />
              </span>
              <span className="card-title-group">
                <span className="card-title">我的课表</span>
                <span className="card-subtitle">{todayCourses.length} 节课今天</span>
              </span>
              <span className="card-open">
                查看
                <ArrowUpRight size={16} />
              </span>
            </div>

            <div className="schedule-preview-list">
              {todayCourses.length === 0 ? (
                <div className="compact-empty">
                  <Sparkles size={18} />
                  <span>今天没有课程，留一点时间给自己。</span>
                </div>
              ) : (
                todayCourses.slice(0, 3).map((course) => {
                  const period = data.schedule.periodTimes.find((item) => item.period === course.period)
                  return (
                    <div className="schedule-preview-row" key={course.id}>
                      <span className="preview-period">0{course.period}</span>
                      <span className="preview-main">
                        <strong>{course.name}</strong>
                        <span>
                          {period ? `${period.start}–${period.end}` : `第 ${course.period} 节`}
                          <i>·</i>
                          {course.room || '地点待定'}
                        </span>
                      </span>
                      {nextCourse?.id === course.id && <span className="next-pill">下一节</span>}
                    </div>
                  )
                })
              )}
            </div>

            {todayCourses.length > 2 && (
              <div className="preview-more">还有 {todayCourses.length - 2} 节课程</div>
            )}

            <div className="week-ribbon" aria-hidden="true">
              {WEEKDAY_SHORT_LABELS.map((label, index) => (
                <span className={index === todayIndex ? 'is-today' : ''} key={label}>
                  <b>{label.slice(0, 1)}</b>
                  <i>{label}</i>
                </span>
              ))}
            </div>
          </button>

          <button
            type="button"
            className="module-card todo-card"
            onClick={(event) => openFromEvent('todos', onOpen, event)}
            onKeyDown={(event) => openFromKeyboard('todos', onOpen, event)}
          >
            <div className="card-heading">
              <span className="card-icon card-icon-coral">
                <CheckSquare2 size={20} />
              </span>
              <span className="card-title-group">
                <span className="card-title">待办事项</span>
                <span className="card-subtitle">{pendingTodos.length} 件待完成</span>
              </span>
              <span className="card-open">
                查看
                <ArrowUpRight size={16} />
              </span>
            </div>

            <div className="todo-preview-list">
              {pendingTodos.length === 0 ? (
                <div className="compact-empty">
                  <Check size={18} />
                  <span>全部完成，今天可以轻松一点。</span>
                </div>
              ) : (
                pendingTodos.slice(0, 3).map((todo) => {
                  const deadline = getDeadlineMeta(todo.dueDate, now)
                  return (
                    <div className="todo-preview-row" key={todo.id}>
                      <Circle size={14} className="todo-preview-circle" />
                      <span className="preview-main">
                        <strong>{todo.title}</strong>
                        <span className={`deadline-text deadline-${deadline.tone}`}>{deadline.label}</span>
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </button>

          <button
            type="button"
            className="module-card notes-card"
            onClick={(event) => openFromEvent('notes', onOpen, event)}
            onKeyDown={(event) => openFromKeyboard('notes', onOpen, event)}
          >
            <div className="card-heading">
              <span className="card-icon card-icon-amber">
                <NotebookPen size={20} />
              </span>
              <span className="card-title-group">
                <span className="card-title">学习笔记</span>
                <span className="card-subtitle">{data.notes.length} 篇笔记</span>
              </span>
              <span className="card-open">
                查看
                <ArrowUpRight size={16} />
              </span>
            </div>

            <div className="notes-preview-list">
              {recentNotes.length === 0 ? (
                <div className="compact-empty">
                  <NotebookPen size={18} />
                  <span>写下第一条学习笔记吧。</span>
                </div>
              ) : (
                recentNotes.slice(0, 3).map((note) => (
                  <div className="note-preview-row" key={note.id}>
                    <span className="note-preview-marker" />
                    <span className="preview-main">
                      <strong>{note.title || '无标题笔记'}</strong>
                      <span>{noteSummary(note.content, 42)}</span>
                    </span>
                  </div>
                ))
              )}
            </div>
          </button>
        </section>

        <button
          type="button"
          className="module-card today-card"
          onClick={(event) => openFromEvent('today', onOpen, event)}
          onKeyDown={(event) => openFromKeyboard('today', onOpen, event)}
        >
          <div className="today-card-top">
            <div>
              <span className="today-label">
                <span className="today-label-dot" />
                今日视图
              </span>
              <p>{formatLongDate(now)}</p>
            </div>
            <span className="card-open card-open-light">
              打开今日视图
              <ArrowUpRight size={16} />
            </span>
          </div>

          <div className="today-hero">
            <div className="today-date-art">
              <span>{getMonthCalendarLabel(now)}</span>
              <strong>{String(now.getDate()).padStart(2, '0')}</strong>
              <em>{weekdayName}</em>
            </div>
            <div className="today-hero-copy">
              <p className="eyebrow">TODAY AT A GLANCE</p>
              <h2>
                {nextCourse ? (
                  <>
                    下一节，<br />
                    {nextCourse.name}。
                  </>
                ) : todayCourses.length > 0 ? (
                  <>
                    今天的课程，<br />
                    已经全部结束。
                  </>
                ) : (
                  <>
                    今天没有课，<br />
                    按自己的节奏来。
                  </>
                )}
              </h2>
              <p>
                {todayCourses.length > 0
                  ? `${todayCourses.length} 节课程，${todayTodos.filter((todo) => !todo.completed).length} 项今天截止。`
                  : `有 ${todayTodos.filter((todo) => !todo.completed).length} 项今天截止，别忘了留时间处理。`}
              </p>
            </div>
            <div className="today-orbit" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="today-preview-columns">
            <section className="today-preview-section">
              <div className="preview-section-title">
                <span>
                  <Clock3 size={15} />
                  今日课程
                </span>
                <b>{todayCourses.length}</b>
              </div>
              <div className="today-course-list">
                {todayCourses.length === 0 ? (
                  <div className="today-empty">今天没有安排课程</div>
                ) : (
                  todayCourses.slice(0, 4).map((course) => {
                    const period = data.schedule.periodTimes.find((item) => item.period === course.period)
                    return (
                      <div className="today-course-row" key={course.id}>
                        <span className="today-course-time">
                          {period?.start ?? `第${course.period}节`}
                          <i>{period?.end ?? ''}</i>
                        </span>
                        <span className="today-course-info">
                          <strong>{course.name}</strong>
                          <small>
                            <MapPin size={12} />
                            {course.room || '地点待定'}
                          </small>
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
            </section>

            <section className="today-preview-section">
              <div className="preview-section-title">
                <span>
                  <CheckSquare2 size={15} />
                  今日待办
                </span>
                <b>{todayTodos.length}</b>
              </div>
              <div className="today-task-list">
                {todayTodos.length === 0 ? (
                  <div className="today-empty">今天没有到期的待办</div>
                ) : (
                  todayTodos.slice(0, 4).map((todo) => (
                    <div className={`today-task-row ${todo.completed ? 'is-complete' : ''}`} key={todo.id}>
                      <span className="task-check">{todo.completed && <Check size={11} />}</span>
                      <span>
                        <strong>{todo.title}</strong>
                        <small>{todo.completed ? '已完成' : '今天截止'}</small>
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </button>
      </div>
    </main>
  )
}
