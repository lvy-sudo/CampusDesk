import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FilePlus2, NotebookPen, Save, Trash2 } from 'lucide-react'
import type { Note } from '../../../shared/types'
import { DetailHeader } from '../components/DetailHeader'
import { ConfirmDialog } from '../components/Modal'
import { RichTextEditor } from '../components/RichTextEditor'
import { formatRelativeTime } from '../lib/date'
import { createId, noteSummary } from '../lib/text'

interface NotesViewProps {
  notes: Note[]
  now: Date
  onChange: (notes: Note[]) => void
  onBack: () => void
  notify: (message: string) => void
}

function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort(
    (first, second) => new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime()
  )
}

function withUpdatedTimestamp(note: Note): Note {
  return {
    ...note,
    title: note.title.trim() || '无标题笔记',
    updatedAt: new Date().toISOString()
  }
}

function replaceNote(notes: Note[], note: Note): Note[] {
  return notes.map((item) => (item.id === note.id ? note : item))
}

export function NotesView({ notes, now, onChange, onBack, notify }: NotesViewProps): JSX.Element {
  const sortedNotes = useMemo(() => sortNotes(notes), [notes])
  const initialNote = sortedNotes[0] ?? null
  const [selectedId, setSelectedId] = useState<string | null>(initialNote?.id ?? null)
  const [draft, setDraft] = useState<Note | null>(initialNote)
  const [dirty, setDirty] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null)
  const draftRef = useRef<Note | null>(draft)
  draftRef.current = draft

  const persistDraft = useCallback(
    (note: Note, silent = false): void => {
      const saved = withUpdatedTimestamp(note)
      onChange(replaceNote(notes, saved))
      setDraft(saved)
      setDirty(false)
      if (!silent) notify('笔记已保存')
    },
    [notes, notify, onChange]
  )

  useEffect(() => {
    if (!dirty || !draft) return
    const timer = window.setTimeout(() => {
      persistDraft(draft, true)
    }, 900)
    return () => window.clearTimeout(timer)
  }, [dirty, draft, persistDraft])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (draftRef.current) persistDraft(draftRef.current)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [persistDraft])

  const selectNote = (note: Note): void => {
    if (draft && dirty) onChange(replaceNote(notes, withUpdatedTimestamp(draft)))
    setSelectedId(note.id)
    setDraft(note)
    setDirty(false)
  }

  const createNote = (): void => {
    const latestNotes = draft && dirty ? replaceNote(notes, withUpdatedTimestamp(draft)) : notes
    const timestamp = new Date().toISOString()
    const note: Note = {
      id: createId('note'),
      title: '无标题笔记',
      content: '',
      createdAt: timestamp,
      updatedAt: timestamp
    }
    onChange([note, ...latestNotes])
    setSelectedId(note.id)
    setDraft(note)
    setDirty(false)
    notify('新笔记已创建')
  }

  const updateDraft = (patch: Partial<Pick<Note, 'title' | 'content'>>): void => {
    setDraft((current) => (current ? { ...current, ...patch } : current))
    setDirty(true)
  }

  const confirmDelete = (): void => {
    if (!deleteTarget) return
    const remaining = notes.filter((note) => note.id !== deleteTarget.id)
    onChange(remaining)
    if (selectedId === deleteTarget.id) {
      const next = sortNotes(remaining)[0] ?? null
      setSelectedId(next?.id ?? null)
      setDraft(next)
      setDirty(false)
    }
    setDeleteTarget(null)
    notify('笔记已删除')
  }

  return (
    <div className="detail-page notes-detail">
      <DetailHeader
        eyebrow="STUDY NOTES"
        title="学习笔记"
        description="用富文本记录灵感、课堂重点与复习提纲。"
        onBack={onBack}
        actions={
          <button type="button" className="button button-primary" onClick={createNote}>
            <FilePlus2 size={16} />
            新建笔记
          </button>
        }
      />

      <section className="detail-canvas notes-canvas">
        <aside className="notes-sidebar">
          <div className="notes-sidebar-heading">
            <span>全部笔记</span>
            <b>{notes.length}</b>
          </div>
          <div className="notes-list">
            {sortedNotes.length === 0 ? (
              <div className="notes-list-empty">
                <NotebookPen size={24} />
                <p>还没有笔记</p>
              </div>
            ) : (
              sortedNotes.map((note) => (
                <div className={`note-list-item ${selectedId === note.id ? 'is-active' : ''}`} key={note.id}>
                  <button type="button" className="note-list-main" onClick={() => selectNote(note)}>
                    <strong>{note.title || '无标题笔记'}</strong>
                    <span>{noteSummary(note.content, 58)}</span>
                    <small>{formatRelativeTime(note.updatedAt, now)}</small>
                  </button>
                  <button
                    type="button"
                    className="note-list-delete"
                    onClick={() => setDeleteTarget(note)}
                    aria-label={`删除${note.title || '无标题笔记'}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        <div className="note-editor-panel">
          {draft ? (
            <>
              <div className="note-editor-header">
                <input
                  className="note-title-input"
                  value={draft.title}
                  onChange={(event) => updateDraft({ title: event.target.value })}
                  placeholder="笔记标题"
                  aria-label="笔记标题"
                />
                <div className="note-save-area">
                  <span className={`save-state ${dirty ? 'is-dirty' : ''}`}>
                    <i />
                    {dirty ? '编辑中 · 将自动保存' : '已保存'}
                  </span>
                  <button type="button" className="button button-secondary button-compact" onClick={() => persistDraft(draft)}>
                    <Save size={15} />
                    保存
                  </button>
                </div>
              </div>
              <RichTextEditor
                key={draft.id}
                value={draft.content}
                onChange={(content) => updateDraft({ content })}
              />
            </>
          ) : (
            <div className="large-empty note-editor-empty">
              <span className="large-empty-icon"><NotebookPen size={26} /></span>
              <h3>选择或新建一篇笔记</h3>
              <p>你的课堂重点与学习思考都会保存在本地。</p>
              <button type="button" className="button button-primary" onClick={createNote}>
                <FilePlus2 size={16} />
                新建笔记
              </button>
            </div>
          )}
        </div>
      </section>

      {deleteTarget && (
        <ConfirmDialog
          title="删除这篇笔记？"
          message={`「${deleteTarget.title || '无标题笔记'}」删除后无法恢复。`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  )
}


