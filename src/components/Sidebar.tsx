import { useState, useRef, useEffect } from 'react'

interface SidebarProps {
  canvases: string[]
  activeCanvas: string | null
  onSelect: (filename: string) => void
  onCreate: (name: string) => void
  onDelete: (filename: string) => void
  onRename: (oldName: string, newName: string) => void
  collapsed: boolean
  onToggle: () => void
}

function displayName(filename: string): string {
  return filename.replace(/\.canvas$/, '')
}

export function Sidebar({
  canvases,
  activeCanvas,
  onSelect,
  onCreate,
  onDelete,
  onRename,
  collapsed,
  onToggle,
}: SidebarProps) {
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; filename: string } | null>(null)
  const [renamingFile, setRenamingFile] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const renameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (renamingFile && renameInputRef.current) {
      renameInputRef.current.focus()
      renameInputRef.current.select()
    }
  }, [renamingFile])

  // Close context menu on outside click
  useEffect(() => {
    if (!contextMenu) return
    const handler = () => setContextMenu(null)
    window.addEventListener('click', handler)
    return () => window.removeEventListener('click', handler)
  }, [contextMenu])

  const handleNewCanvas = () => {
    const name = prompt('Canvas name:')?.trim()
    if (name) onCreate(name)
  }

  const startRename = (filename: string) => {
    setRenamingFile(filename)
    setRenameValue(displayName(filename))
    setContextMenu(null)
  }

  const commitRename = () => {
    if (renamingFile && renameValue.trim()) {
      onRename(renamingFile, renameValue.trim())
    }
    setRenamingFile(null)
  }

  if (collapsed) {
    return (
      <div className="flex flex-col items-center py-3 px-2 border-r border-gray-100 bg-white w-10 shrink-0">
        <button
          type="button"
          onClick={onToggle}
          title="Expand sidebar"
          className="text-gray-400 hover:text-gray-600 p-1 rounded hover:bg-gray-100 transition-colors"
        >
          »
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col w-[220px] shrink-0 border-r border-gray-100 bg-white h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-gray-100">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Canvases</span>
        <div className="flex gap-1">
          <button
            type="button"
            title="New canvas"
            onClick={handleNewCanvas}
            className="text-gray-400 hover:text-gray-600 text-base leading-none p-0.5 rounded hover:bg-gray-100 transition-colors"
          >
            +
          </button>
          <button
            type="button"
            onClick={onToggle}
            title="Collapse sidebar"
            className="text-gray-400 hover:text-gray-600 text-xs leading-none p-1 rounded hover:bg-gray-100 transition-colors"
          >
            «
          </button>
        </div>
      </div>

      {/* Canvas list */}
      <div className="flex-1 overflow-y-auto py-1">
        {canvases.length === 0 ? (
          <p className="text-xs text-gray-300 px-3 py-4 text-center">No canvases yet</p>
        ) : (
          canvases.map((filename) => (
            <div
              key={filename}
              className={[
                'group flex items-center px-3 py-1.5 cursor-pointer rounded-md mx-1 transition-colors',
                activeCanvas === filename
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-50',
              ].join(' ')}
              onClick={() => onSelect(filename)}
              onContextMenu={(e) => {
                e.preventDefault()
                setContextMenu({ x: e.clientX, y: e.clientY, filename })
              }}
            >
              <span className="text-xs mr-2 opacity-50">◻</span>
              {renamingFile === filename ? (
                <input
                  ref={renameInputRef}
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename()
                    if (e.key === 'Escape') setRenamingFile(null)
                  }}
                  onBlur={commitRename}
                  className="flex-1 text-xs bg-white border border-blue-300 rounded px-1 focus:outline-none"
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="text-xs truncate flex-1">{displayName(filename)}</span>
              )}
            </div>
          ))
        )}
      </div>

      {/* Context menu */}
      {contextMenu && (
        <div
          className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-[140px]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="w-full text-left text-xs px-3 py-1.5 hover:bg-gray-50 text-gray-700"
            onClick={() => startRename(contextMenu.filename)}
          >
            Rename
          </button>
          <button
            type="button"
            className="w-full text-left text-xs px-3 py-1.5 hover:bg-red-50 text-red-500"
            onClick={() => {
              if (confirm(`Delete "${displayName(contextMenu.filename)}"?`)) {
                onDelete(contextMenu.filename)
              }
              setContextMenu(null)
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  )
}
