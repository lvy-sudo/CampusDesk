import { useMemo, useState } from 'react'
import { CalendarDays, Check, CheckCircle2, Circle, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Todo } from '../../../shared/types'
import { DetailHeader } from '../components/DetailHeader'
import { ConfirmDialog, Modal } from '../components/Modal'
import { getDeadlineMeta, toDateKey } from '../lib/date'
import { createId } from '../lib/text'

type TodoFilter = 'all' | 'pending' | 'completed'

interface TodoViewProps {
  todos: Todo[]
  now: Date
  onChange: (todos: Todo[]) => void
  onBack: () => void
  notify: (message: string) => void
}

interface TodoFormProps {
  todo: Todo | null
  now: Date
  onSave: (todo: Todo) => void
  onDelete: (todo: Todo) => void
  onClose: () => void
}

function TodoForm({ todo, now, onSave, onDelete, onClose }: TodoFormProps): JSX.Element {
  const [title, setTitle] = useState(todo?.title ?? '')
  const [description, setDescription] = useState(todo?.description ?? '')
  const [dueDate, setDueDate] = useState(todo?.dueDate ?? toDateKey(now))
  const [error, setError] = useState('')

  const submit = (): void => {
    if (!title.trim()) {
      setError('请填写待办标题')
      return
    }
    if (!dueDate) {
      setError('请选择截止日期')
      return
    }
    onSave({
      id: todo?.id ?? createId('todo'),
      title: title.trim(),
      description: description.trim(),
      dueDate,
      completed: todo?.completed ?? false,
      createdAt: todo?.createdAt ?? new Date().toISOString()
    })
  }

  return (
    <Modal
      title={todo ? '编辑待办' : '新增待办'}
      subtitle="给任务一个明确的截止日期"
      onClose={onClose}
      footer={
        <>
          {todo && (
            <button type="button" className="button button-ghost-danger" onClick={() => onDelete(todo)}>
              <Trash2 size={16} />
              删除待办
            </button>
          )}
          <span className="modal-footer-spacer" />
          <button type="button" className="button button-secondary" onClick={onClose}>取消</button>
          <button type="button" className="button button-primary" onClick={submit}>保存待办</button>
        </>
      }
    >
      <div className="form-grid">
        <label className="form-field form-field-wide">
          <span>标题 <b>*</b></span>
          <input
            autoFocus
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              setError('')
            }}
            placeholder="例如：提交课程设计选题"
          />
          {error && <small className="field-error">{error}</small>}
        </label>
        <label className="form-field form-field-wide">
          <span>详细描述</span>
          <textarea
            rows={5}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="补充任务要求、提醒或相关资料…"
          />
        </label>
        <label className="form-field form-field-wide">
          <span>截止日期 <b>*</b></span>
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </label>
      </div>
    </Modal>
  )
}

export function TodoView({ todos, now, onChange, onBack, notify }: TodoViewProps): JSX.Element {
  const [filter, setFilter] = useState<TodoFilter>('all')
  const [editor, setEditor] = useState<{ open: boolean; todo: Todo | null }>({ open: false, todo: null })
  const [deleteTarget, setDeleteTarget] = useState<Todo | null>(null)

  const sortedTodos = useMemo(
    () =>
      [...todos].sort((first, second) => {
        const dueComparison = first.dueDate.localeCompare(second.dueDate)
        if (dueComparison !== 0) return dueComparison
        return Number(first.completed) - Number(second.completed)
      }),
    [todos]
  )

  const visibleTodos = sortedTodos.filter((todo) => {
    if (filter === 'pending') return !todo.completed
    if (filter === 'completed') return todo.completed
    return true
  })

  const pendingCount = todos.filter((todo) => !todo.completed).length
  const completedCount = todos.length - pendingCount
  const overdueCount = todos.filter(
    (todo) => !todo.completed && getDeadlineMeta(todo.dueDate, now).tone === 'overdue'
  ).length

  const handleSave = (todo: Todo): void => {
    const exists = todos.some((item) => item.id === todo.id)
    onChange(exists ? todos.map((item) => (item.id === todo.id ? todo : item)) : [...todos, todo])
    setEditor({ open: false, todo: null })
    notify(exists ? '待办已更新' : '待办已添加')
  }

  const toggleTodo = (todo: Todo): void => {
    onChange(
      todos.map((item) => (item.id === todo.id ? { ...item, completed: !item.completed } : item))
    )
    notify(todo.completed ? '待办已恢复' : '完成了一项待办')
  }

  const confirmDelete = (): void => {
    if (!deleteTarget) return
    onChange(todos.filter((todo) => todo.id !== deleteTarget.id))
    setDeleteTarget(null)
    notify('待办已删除')
  }

  return (
    <div className="detail-page todo-detail">
      <DetailHeader
        eyebrow="TASK BOARD"
        title="待办事项"
        description="按截止日期整理任务，让每一件小事都有落点。"
        onBack={onBack}
        actions={
          <button
            type="button"
            className="button button-primary"
            onClick={() => setEditor({ open: true, todo: null })}
          >
            <Plus size={16} />
            新增待办
          </button>
        }
      />

      <section className="detail-canvas todo-canvas">
        <div className="todo-stat-row">
          <div className="todo-stat">
            <span className="stat-icon stat-icon-coral"><Circle size={17} /></span>
            <span><small>待完成</small><strong>{pendingCount}</strong></span>
          </div>
          <div className="todo-stat">
            <span className="stat-icon stat-icon-red"><CalendarDays size={17} /></span>
            <span><small>已逾期</small><strong>{overdueCount}</strong></span>
          </div>
          <div className="todo-stat">
            <span className="stat-icon stat-icon-green"><CheckCircle2 size={17} /></span>
            <span><small>已完成</small><strong>{completedCount}</strong></span>
          </div>
        </div>

        <div className="list-toolbar">
          <div className="segmented-control" role="tablist" aria-label="筛选待办">
            <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
              全部 <span>{todos.length}</span>
            </button>
            <button type="button" className={filter === 'pending' ? 'active' : ''} onClick={() => setFilter('pending')}>
              待完成 <span>{pendingCount}</span>
            </button>
            <button type="button" className={filter === 'completed' ? 'active' : ''} onClick={() => setFilter('completed')}>
              已完成 <span>{completedCount}</span>
            </button>
          </div>
          <p>按截止日期从近到远排列</p>
        </div>

        <div className="todo-list">
          {visibleTodos.length === 0 ? (
            <div className="large-empty">
              <span className="large-empty-icon"><CheckCircle2 size={26} /></span>
              <h3>{filter === 'completed' ? '还没有完成的待办' : '这里暂时没有待办'}</h3>
              <p>{filter === 'completed' ? '完成任务后，它们会出现在这里。' : '给自己加一件小事，从今天开始。'}</p>
            </div>
          ) : (
            visibleTodos.map((todo) => {
              const deadline = getDeadlineMeta(todo.dueDate, now, todo.completed)
              return (
                <article className={`todo-item ${todo.completed ? 'is-complete' : ''}`} key={todo.id}>
                  <button
                    type="button"
                    className={`todo-checkbox ${todo.completed ? 'is-checked' : ''}`}
                    onClick={() => toggleTodo(todo)}
                    aria-label={todo.completed ? '标记为未完成' : '标记为已完成'}
                  >
                    {todo.completed && <Check size={15} strokeWidth={2.7} />}
                  </button>
                  <div className="todo-item-main">
                    <div className="todo-item-heading">
                      <h3>{todo.title}</h3>
                      <span className={`deadline-badge deadline-${deadline.tone}`}>{deadline.label}</span>
                    </div>
                    {todo.description && <p>{todo.description}</p>}
                  </div>
                  <div className="todo-item-actions">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => setEditor({ open: true, todo })}
                      aria-label={`编辑${todo.title}`}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button icon-button-danger"
                      onClick={() => setDeleteTarget(todo)}
                      aria-label={`删除${todo.title}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              )
            })
          )}
        </div>
      </section>

      {editor.open && (
        <TodoForm
          todo={editor.todo}
          now={now}
          onSave={handleSave}
          onClose={() => setEditor({ open: false, todo: null })}
          onDelete={(todo) => {
            setEditor({ open: false, todo: null })
            setDeleteTarget(todo)
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="删除这条待办？"
          message={`「${deleteTarget.title}」将从列表中永久移除。`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  )
}
