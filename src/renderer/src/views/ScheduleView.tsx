import { useMemo, useState } from 'react'
import { CalendarPlus, Clock3, MapPin, Plus, Trash2, UserRound } from 'lucide-react'
import type { Course, PeriodTime, ScheduleData } from '../../../shared/types'
import { DetailHeader } from '../components/DetailHeader'
import { ConfirmDialog, Modal } from '../components/Modal'
import { WEEKDAY_LABELS, getDayIndex } from '../lib/date'
import { createId } from '../lib/text'

interface ScheduleViewProps {
  schedule: ScheduleData
  now: Date
  onChange: (schedule: ScheduleData) => void
  onBack: () => void
  notify: (message: string) => void
}

interface CourseEditorState {
  course: Course | null
  day: number
  period: number
}

interface CourseFormProps {
  initial: CourseEditorState
  periodTimes: PeriodTime[]
  onSave: (course: Course) => void
  onDelete: (course: Course) => void
  onClose: () => void
}

function CourseForm({ initial, periodTimes, onSave, onDelete, onClose }: CourseFormProps): JSX.Element {
  const [name, setName] = useState(initial.course?.name ?? '')
  const [teacher, setTeacher] = useState(initial.course?.teacher ?? '')
  const [room, setRoom] = useState(initial.course?.room ?? '')
  const [day, setDay] = useState(initial.course?.day ?? initial.day)
  const [period, setPeriod] = useState(initial.course?.period ?? initial.period)
  const [error, setError] = useState('')

  const submit = (): void => {
    if (!name.trim()) {
      setError('请填写课程名称')
      return
    }
    onSave({
      id: initial.course?.id ?? createId('course'),
      day,
      period,
      name: name.trim(),
      teacher: teacher.trim(),
      room: room.trim()
    })
  }

  return (
    <Modal
      title={initial.course ? '编辑课程' : '添加课程'}
      subtitle="课程信息会同步到本周课表与今日视图"
      onClose={onClose}
      footer={
        <>
          {initial.course && (
            <button type="button" className="button button-ghost-danger" onClick={() => onDelete(initial.course!)}>
              <Trash2 size={16} />
              删除课程
            </button>
          )}
          <span className="modal-footer-spacer" />
          <button type="button" className="button button-secondary" onClick={onClose}>
            取消
          </button>
          <button type="button" className="button button-primary" onClick={submit}>
            保存课程
          </button>
        </>
      }
    >
      <div className="form-grid">
        <label className="form-field form-field-wide">
          <span>课程名称 <b>*</b></span>
          <input
            autoFocus
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
            placeholder="例如：高等数学"
          />
          {error && <small className="field-error">{error}</small>}
        </label>

        <label className="form-field">
          <span>星期</span>
          <select value={day} onChange={(event) => setDay(Number(event.target.value))}>
            {WEEKDAY_LABELS.map((label, index) => (
              <option value={index} key={label}>{label}</option>
            ))}
          </select>
        </label>

        <label className="form-field">
          <span>节次</span>
          <select value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
            {periodTimes.map((item) => (
              <option value={item.period} key={item.period}>
                第 {item.period} 节 · {item.start}–{item.end}
              </option>
            ))}
          </select>
        </label>

        <label className="form-field">
          <span>教师</span>
          <input value={teacher} onChange={(event) => setTeacher(event.target.value)} placeholder="教师姓名" />
        </label>

        <label className="form-field">
          <span>教室</span>
          <input value={room} onChange={(event) => setRoom(event.target.value)} placeholder="例如：博学楼 A201" />
        </label>
      </div>
    </Modal>
  )
}

interface PeriodSettingsProps {
  periodTimes: PeriodTime[]
  onSave: (periodTimes: PeriodTime[]) => void
  onClose: () => void
}

function PeriodSettings({ periodTimes, onSave, onClose }: PeriodSettingsProps): JSX.Element {
  const [times, setTimes] = useState(periodTimes)

  const updateTime = (period: number, field: 'start' | 'end', value: string): void => {
    setTimes((current) =>
      current.map((item) => (item.period === period ? { ...item, [field]: value } : item))
    )
  }

  return (
    <Modal
      title="调整节次时间"
      subtitle="这些时间会用于课表与今日视图"
      size="large"
      onClose={onClose}
      footer={
        <>
          <span className="modal-footer-spacer" />
          <button type="button" className="button button-secondary" onClick={onClose}>取消</button>
          <button type="button" className="button button-primary" onClick={() => onSave(times)}>保存时间</button>
        </>
      }
    >
      <div className="period-settings-grid">
        {times.map((item) => (
          <div className="period-setting-row" key={item.period}>
            <span>第 {item.period} 节</span>
            <label>
              <small>开始</small>
              <input type="time" value={item.start} onChange={(event) => updateTime(item.period, 'start', event.target.value)} />
            </label>
            <span className="time-dash">—</span>
            <label>
              <small>结束</small>
              <input type="time" value={item.end} onChange={(event) => updateTime(item.period, 'end', event.target.value)} />
            </label>
          </div>
        ))}
      </div>
    </Modal>
  )
}

function courseColor(name: string): string {
  const hue = [...name].reduce((total, character) => total + character.charCodeAt(0), 0) % 360
  return `hsl(${hue} 46% 91%)`
}

export function ScheduleView({ schedule, now, onChange, onBack, notify }: ScheduleViewProps): JSX.Element {
  const [editor, setEditor] = useState<CourseEditorState | null>(null)
  const [showPeriods, setShowPeriods] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null)
  const todayIndex = getDayIndex(now)

  const courseLookup = useMemo(() => {
    const lookup = new Map<string, Course>()
    schedule.courses.forEach((course) => lookup.set(`${course.day}-${course.period}`, course))
    return lookup
  }, [schedule.courses])

  const handleCellClick = (day: number, period: number): void => {
    const course = courseLookup.get(`${day}-${period}`) ?? null
    setEditor({ course, day, period })
  }

  const handleSaveCourse = (course: Course): void => {
    const conflict = schedule.courses.find(
      (item) =>
        item.day === course.day &&
        item.period === course.period &&
        item.id !== course.id
    )
    if (conflict) {
      notify(`这个时间已有「${conflict.name}」，请先调整或删除原课程。`)
      return
    }

    const exists = schedule.courses.some((item) => item.id === course.id)
    const courses = exists
      ? schedule.courses.map((item) => (item.id === course.id ? course : item))
      : [...schedule.courses, course]
    onChange({ ...schedule, courses })
    setEditor(null)
    notify(exists ? '课程已更新' : '课程已添加')
  }

  const confirmDelete = (): void => {
    if (!deleteTarget) return
    onChange({
      ...schedule,
      courses: schedule.courses.filter((course) => course.id !== deleteTarget.id)
    })
    setDeleteTarget(null)
    notify('课程已删除')
  }

  return (
    <div className="detail-page schedule-detail">
      <DetailHeader
        eyebrow="WEEKLY SCHEDULE"
        title="我的课表"
        description={`本周共 ${schedule.courses.length} 节课程。点击任意单元格即可添加或编辑。`}
        onBack={onBack}
        actions={
          <>
            <button type="button" className="button button-secondary" onClick={() => setShowPeriods(true)}>
              <Clock3 size={16} />
              节次时间
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setEditor({ course: null, day: todayIndex, period: 1 })}
            >
              <Plus size={16} />
              添加课程
            </button>
          </>
        }
      />

      <section className="detail-canvas schedule-canvas">
        <div className="schedule-legend">
          <span><i className="legend-dot legend-dot-today" />今天</span>
          <span><i className="legend-dot legend-dot-course" />已安排课程</span>
          <span className="schedule-tip"><CalendarPlus size={14} />点击空格快速添加</span>
        </div>

        <div className="schedule-table-scroll">
          <table className="schedule-table">
            <thead>
              <tr>
                <th className="period-heading">节次</th>
                {WEEKDAY_LABELS.map((label, index) => (
                  <th className={index === todayIndex ? 'is-today' : ''} key={label}>
                    <span>{label}</span>
                    <small>{['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][index]}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schedule.periodTimes.map((periodTime) => (
                <tr key={periodTime.period}>
                  <th className="period-cell" scope="row">
                    <strong>{periodTime.period}</strong>
                    <span>{periodTime.start}<br />{periodTime.end}</span>
                  </th>
                  {WEEKDAY_LABELS.map((label, day) => {
                    const course = courseLookup.get(`${day}-${periodTime.period}`)
                    return (
                      <td className={day === todayIndex ? 'is-today-column' : ''} key={`${day}-${periodTime.period}`}>
                        <button
                          type="button"
                          className={`course-cell ${course ? 'has-course' : ''}`}
                          style={course ? { background: courseColor(course.name) } : undefined}
                          onClick={() => handleCellClick(day, periodTime.period)}
                          aria-label={`${label}第${periodTime.period}节${course ? `，${course.name}` : '，点击添加课程'}`}
                        >
                          {course ? (
                            <>
                              <strong>{course.name}</strong>
                              {course.room && <span><MapPin size={11} />{course.room}</span>}
                              {course.teacher && <small><UserRound size={11} />{course.teacher}</small>}
                            </>
                          ) : (
                            <span className="empty-cell-plus">+</span>
                          )}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {editor && (
        <CourseForm
          initial={editor}
          periodTimes={schedule.periodTimes}
          onSave={handleSaveCourse}
          onDelete={(course) => {
            setEditor(null)
            setDeleteTarget(course)
          }}
          onClose={() => setEditor(null)}
        />
      )}

      {showPeriods && (
        <PeriodSettings
          periodTimes={schedule.periodTimes}
          onClose={() => setShowPeriods(false)}
          onSave={(periodTimes) => {
            onChange({ ...schedule, periodTimes })
            setShowPeriods(false)
            notify('节次时间已更新')
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="删除这门课程？"
          message={`「${deleteTarget.name}」将从本周课表中移除。`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  )
}
