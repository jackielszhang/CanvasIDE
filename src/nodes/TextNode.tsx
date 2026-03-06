import { useState, useCallback, useRef } from 'react'
import { Handle, Position, NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

interface TextNodeData {
  text: string
  label?: string
}

export function TextNode({ id, data, selected }: NodeProps) {
  const { text } = data as TextNodeData
  const [isEditing, setIsEditing] = useState(false)
  const { updateNodeData } = useReactFlow()
  const containerRef = useRef<HTMLDivElement>(null)

  const editor = useEditor({
    extensions: [StarterKit],
    content: text || '<p></p>',
    editable: false,
    onUpdate: ({ editor }) => {
      updateNodeData(id, { text: editor.getHTML() })
    },
  })

  const enterEdit = useCallback(() => {
    if (!isEditing && editor) {
      setIsEditing(true)
      editor.setEditable(true)
      setTimeout(() => editor.commands.focus('end'), 10)
    }
  }, [isEditing, editor])

  const exitEdit = useCallback(() => {
    if (isEditing && editor) {
      setIsEditing(false)
      editor.setEditable(false)
    }
  }, [isEditing, editor])

  return (
    <div
      ref={containerRef}
      onDoubleClick={enterEdit}
      onBlur={(e) => {
        // Only exit if focus left the entire node
        if (!containerRef.current?.contains(e.relatedTarget as Node)) {
          exitEdit()
        }
      }}
      className="relative w-full h-full"
    >
      <NodeResizer
        minWidth={120}
        minHeight={60}
        isVisible={selected as boolean}
        lineClassName="border-blue-400"
        handleClassName="bg-blue-400 border-white"
      />

      <div
        className={[
          'w-full h-full bg-white rounded-lg border overflow-hidden',
          selected ? 'border-blue-400 ring-2 ring-blue-100' : 'border-gray-200',
          'shadow-sm',
        ].join(' ')}
      >
        {/* Header drag handle */}
        <div className="h-1 bg-gray-100 cursor-grab active:cursor-grabbing" />

        <div
          className={[
            'px-3 py-2 h-[calc(100%-4px)] overflow-auto',
            !isEditing ? 'cursor-default select-none' : 'cursor-text',
          ].join(' ')}
        >
          {isEditing && (
            <div className="flex gap-1 mb-1 pb-1 border-b border-gray-100 flex-wrap">
              <FormatButton
                active={editor?.isActive('bold')}
                onClick={() => editor?.chain().focus().toggleBold().run()}
                title="Bold (Cmd+B)"
              >
                <strong>B</strong>
              </FormatButton>
              <FormatButton
                active={editor?.isActive('italic')}
                onClick={() => editor?.chain().focus().toggleItalic().run()}
                title="Italic (Cmd+I)"
              >
                <em>I</em>
              </FormatButton>
              <FormatButton
                active={editor?.isActive('code')}
                onClick={() => editor?.chain().focus().toggleCode().run()}
                title="Inline code"
              >
                <span className="font-mono text-xs">`c`</span>
              </FormatButton>
              <FormatButton
                active={false}
                onClick={exitEdit}
                title="Done editing"
                className="ml-auto text-gray-400"
              >
                ✓
              </FormatButton>
            </div>
          )}
          <EditorContent editor={editor} className="tiptap text-sm text-gray-800 leading-relaxed" />
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!bg-gray-400 hover:!bg-blue-500"
      />
      <Handle
        type="target"
        position={Position.Left}
        className="!bg-gray-400 hover:!bg-blue-500"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!bg-gray-400 hover:!bg-blue-500"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="!bg-gray-400 hover:!bg-blue-500"
      />
    </div>
  )
}

function FormatButton({
  children,
  active,
  onClick,
  title,
  className = '',
}: {
  children: React.ReactNode
  active?: boolean
  onClick: () => void
  title: string
  className?: string
}) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => {
        e.preventDefault() // prevent blur
        onClick()
      }}
      className={[
        'px-1.5 py-0.5 rounded text-xs leading-none transition-colors',
        active ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}
