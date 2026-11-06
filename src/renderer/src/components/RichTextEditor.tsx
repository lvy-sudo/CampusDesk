import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Bold, Italic, List, ListOrdered, Redo2, Undo2 } from 'lucide-react'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
}

export function RichTextEditor({ value, onChange }: RichTextEditorProps): JSX.Element {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3]
        }
      }),
      Placeholder.configure({
        placeholder: '从这里开始记录…'
      })
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'note-prose'
      }
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML())
    }
  })

  if (!editor) return <div className="editor-loading">正在准备编辑器…</div>

  const headingValue = editor.isActive('heading', { level: 1 })
    ? '1'
    : editor.isActive('heading', { level: 2 })
      ? '2'
      : editor.isActive('heading', { level: 3 })
        ? '3'
        : '0'

  const setHeading = (value: string): void => {
    if (value === '0') {
      editor.chain().focus().setParagraph().run()
      return
    }
    editor
      .chain()
      .focus()
      .toggleHeading({ level: Number(value) as 1 | 2 | 3 })
      .run()
  }

  return (
    <div className="rich-editor">
      <div className="editor-toolbar">
        <select
          className="heading-select"
          value={headingValue}
          onChange={(event) => setHeading(event.target.value)}
          aria-label="文本样式"
        >
          <option value="0">正文</option>
          <option value="1">标题 1</option>
          <option value="2">标题 2</option>
          <option value="3">标题 3</option>
        </select>
        <span className="toolbar-divider" />
        <button
          type="button"
          className={editor.isActive('bold') ? 'is-active' : ''}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="加粗"
          aria-label="加粗"
        >
          <Bold size={16} />
        </button>
        <button
          type="button"
          className={editor.isActive('italic') ? 'is-active' : ''}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="斜体"
          aria-label="斜体"
        >
          <Italic size={16} />
        </button>
        <span className="toolbar-divider" />
        <button
          type="button"
          className={editor.isActive('bulletList') ? 'is-active' : ''}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="无序列表"
          aria-label="无序列表"
        >
          <List size={16} />
        </button>
        <button
          type="button"
          className={editor.isActive('orderedList') ? 'is-active' : ''}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="有序列表"
          aria-label="有序列表"
        >
          <ListOrdered size={16} />
        </button>
        <span className="toolbar-divider" />
        <button type="button" onClick={() => editor.chain().focus().undo().run()} title="撤销" aria-label="撤销">
          <Undo2 size={16} />
        </button>
        <button type="button" onClick={() => editor.chain().focus().redo().run()} title="重做" aria-label="重做">
          <Redo2 size={16} />
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}


