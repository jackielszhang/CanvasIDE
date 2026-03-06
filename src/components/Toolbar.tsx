import type { SaveStatus } from '../hooks/useAutoSave'

interface ToolbarProps {
  onAddNode: (type: 'text' | 'image' | 'embed') => void
  saveStatus: SaveStatus
  workspaceName: string
}

export function Toolbar({ onAddNode, saveStatus, workspaceName }: ToolbarProps) {
  return (
    <div className="absolute top-0 left-0 right-0 z-10 flex items-center gap-2 px-4 py-2 bg-white/90 backdrop-blur-sm border-b border-gray-100">
      {/* Workspace name */}
      <span className="text-xs font-medium text-gray-400 mr-2 hidden sm:block">
        {workspaceName}
      </span>

      <div className="h-4 w-px bg-gray-200 hidden sm:block" />

      {/* Node type buttons */}
      <div className="flex items-center gap-1">
        <ToolbarButton
          onClick={() => onAddNode('text')}
          title="Add Text node (double-click canvas to add here)"
          label="Text"
          icon="T"
          iconClass="font-semibold text-gray-600"
        />
        <ToolbarButton
          onClick={() => onAddNode('image')}
          title="Add Image node"
          label="Image"
          icon="🖼"
        />
        <ToolbarButton
          onClick={() => onAddNode('embed')}
          title="Add Embed node (for websites + localhost)"
          label="Embed"
          icon="🌐"
        />
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Save status */}
      <SaveIndicator status={saveStatus} />
    </div>
  )
}

function ToolbarButton({
  onClick,
  title,
  label,
  icon,
  iconClass = '',
}: {
  onClick: () => void
  title: string
  label: string
  icon: string
  iconClass?: string
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-800 transition-colors font-medium"
    >
      <span className={iconClass}>{icon}</span>
      <span>{label}</span>
    </button>
  )
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === 'idle') return null

  return (
    <div className="flex items-center gap-1.5 text-xs">
      {status === 'saving' ? (
        <>
          <span className="inline-block w-2 h-2 border border-gray-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-gray-400">Saving…</span>
        </>
      ) : (
        <>
          <span className="inline-block w-2 h-2 bg-green-400 rounded-full" />
          <span className="text-green-600">Saved</span>
        </>
      )}
    </div>
  )
}
