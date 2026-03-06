import { useState, useCallback, useContext } from 'react'
import { Handle, Position, NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react'
import { WorkspaceContext } from '../context/WorkspaceContext'
import { writeAssetFile } from '../utils/fileSystem'

interface ImageNodeData {
  url: string
  label?: string
}

export function ImageNode({ id, data, selected }: NodeProps) {
  const { url, label } = data as ImageNodeData
  const [inputUrl, setInputUrl] = useState(url || '')
  const [isEditingUrl, setIsEditingUrl] = useState(!url)
  const [isDragOver, setIsDragOver] = useState(false)
  const { updateNodeData } = useReactFlow()
  const workspace = useContext(WorkspaceContext)

  const applyUrl = useCallback((u: string) => {
    if (u.trim()) {
      updateNodeData(id, { url: u.trim() })
      setIsEditingUrl(false)
    }
  }, [id, updateNodeData])

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (!file || !file.type.startsWith('image/')) return

    if (workspace?.dirHandle) {
      try {
        const arrayBuffer = await file.arrayBuffer()
        const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
        const relativePath = await writeAssetFile(workspace.dirHandle, safeName, arrayBuffer)
        updateNodeData(id, { url: relativePath, label: file.name })
        setInputUrl(relativePath)
        setIsEditingUrl(false)
      } catch (err) {
        console.error('Failed to save image asset:', err)
      }
    } else {
      // No workspace — use object URL (temp)
      const blobUrl = URL.createObjectURL(file)
      updateNodeData(id, { url: blobUrl, label: file.name })
      setInputUrl(blobUrl)
      setIsEditingUrl(false)
    }
  }, [id, updateNodeData, workspace])

  const resolvedUrl = url?.startsWith('assets/')
    ? url  // Will be resolved to blob URL by parent if needed; for now treat as relative
    : url

  return (
    <div className="relative w-full h-full">
      <NodeResizer
        minWidth={120}
        minHeight={80}
        isVisible={selected as boolean}
        lineClassName="border-blue-400"
        handleClassName="bg-blue-400 border-white"
      />

      <div
        className={[
          'w-full h-full bg-white rounded-lg border overflow-hidden flex flex-col',
          selected ? 'border-blue-400 ring-2 ring-blue-100' : 'border-gray-200',
          'shadow-sm',
          isDragOver ? 'border-blue-400 bg-blue-50' : '',
        ].join(' ')}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true) }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
      >
        {/* Top bar */}
        <div className="flex items-center gap-1 px-2 py-1 border-b border-gray-100 bg-gray-50 shrink-0">
          <span className="text-gray-400 text-xs">🖼</span>
          {label && <span className="text-xs text-gray-500 truncate flex-1">{label}</span>}
          <button
            type="button"
            title="Change image"
            onClick={() => setIsEditingUrl(true)}
            className="ml-auto text-gray-400 hover:text-gray-600 text-xs px-1"
          >
            ✎
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden relative">
          {isEditingUrl ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4">
              <p className="text-xs text-gray-400 text-center">
                Enter an image URL or drop an image file here
              </p>
              <input
                type="text"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyUrl(inputUrl)
                  if (e.key === 'Escape') {
                    if (url) setIsEditingUrl(false)
                  }
                }}
                placeholder="https://example.com/image.png"
                autoFocus
                className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:border-blue-400"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => applyUrl(inputUrl)}
                  className="text-xs bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
                >
                  Apply
                </button>
                {url && (
                  <button
                    type="button"
                    onClick={() => setIsEditingUrl(false)}
                    className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ) : resolvedUrl ? (
            <img
              src={resolvedUrl}
              alt={label || 'image'}
              className="w-full h-full object-contain"
              draggable={false}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-gray-300 text-sm">
              Drop image or enter URL
            </div>
          )}
        </div>
      </div>

      <Handle type="source" position={Position.Right} className="!bg-gray-400 hover:!bg-blue-500" />
      <Handle type="target" position={Position.Left} className="!bg-gray-400 hover:!bg-blue-500" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="!bg-gray-400 hover:!bg-blue-500" />
      <Handle type="target" position={Position.Top} id="top" className="!bg-gray-400 hover:!bg-blue-500" />
    </div>
  )
}
