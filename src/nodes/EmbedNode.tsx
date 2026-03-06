import { useState, useCallback, useRef } from 'react'
import { Handle, Position, NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react'

interface EmbedNodeData {
  url: string
  label?: string
}

export function EmbedNode({ id, data, selected }: NodeProps) {
  const { url, label } = data as EmbedNodeData
  const [inputUrl, setInputUrl] = useState(url || '')
  const [iframeKey, setIframeKey] = useState(0)
  const { updateNodeData } = useReactFlow()
  const inputRef = useRef<HTMLInputElement>(null)

  const navigate = useCallback((u: string) => {
    const trimmed = u.trim()
    if (!trimmed) return
    const withProtocol = trimmed.match(/^https?:\/\//) ? trimmed : `http://${trimmed}`
    updateNodeData(id, { url: withProtocol })
    setInputUrl(withProtocol)
    setIframeKey((k) => k + 1)
  }, [id, updateNodeData])

  const reload = useCallback(() => {
    setIframeKey((k) => k + 1)
  }, [])

  const hostname = (() => {
    try {
      return new URL(url || '').hostname || 'embed'
    } catch {
      return url || 'embed'
    }
  })()

  return (
    <div className="relative w-full h-full">
      <NodeResizer
        minWidth={240}
        minHeight={160}
        isVisible={selected as boolean}
        lineClassName="border-blue-400"
        handleClassName="bg-blue-400 border-white"
      />

      <div
        className={[
          'w-full h-full bg-white rounded-lg border overflow-hidden flex flex-col',
          selected ? 'border-blue-400 ring-2 ring-blue-100' : 'border-gray-200',
          'shadow-sm',
        ].join(' ')}
      >
        {/* Address bar */}
        <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-gray-100 bg-gray-50 shrink-0">
          <span className="text-gray-400 text-xs shrink-0">🌐</span>

          <input
            ref={inputRef}
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                navigate(inputUrl)
                inputRef.current?.blur()
              }
              if (e.key === 'Escape') {
                setInputUrl(url || '')
                inputRef.current?.blur()
              }
            }}
            onFocus={(e) => e.target.select()}
            placeholder="http://localhost:3000"
            className="flex-1 min-w-0 text-xs bg-white border border-gray-200 rounded px-2 py-0.5 focus:outline-none focus:border-blue-400 font-mono"
            title={url || 'Enter URL'}
          />

          {/* Reload */}
          <button
            type="button"
            title="Reload"
            onClick={reload}
            className="shrink-0 text-gray-400 hover:text-gray-600 text-sm leading-none p-0.5 rounded hover:bg-gray-200 transition-colors"
          >
            ↺
          </button>

          {/* Open in new tab */}
          <button
            type="button"
            title="Open in new tab"
            onClick={() => url && window.open(url, '_blank')}
            disabled={!url}
            className="shrink-0 text-gray-400 hover:text-gray-600 text-xs leading-none p-0.5 rounded hover:bg-gray-200 transition-colors disabled:opacity-30"
          >
            ↗
          </button>
        </div>

        {/* iframe */}
        <div className="flex-1 relative overflow-hidden">
          {url ? (
            <>
              <iframe
                key={iframeKey}
                src={url}
                title={label || hostname}
                // Critical: allow scripts + same-origin for localhost apps to function
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
                allow="clipboard-read; clipboard-write"
                className="w-full h-full border-0 block"
                // When node is NOT selected, block pointer events so canvas pan/zoom works
                style={{ pointerEvents: selected ? 'auto' : 'none' }}
              />
              {/* Interaction blocker when not selected (shows on hover to hint it's clickable) */}
              {!selected && (
                <div
                  className="absolute inset-0 cursor-pointer"
                  title="Click to select, then interact with embed"
                />
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-gray-400">
              <span className="text-3xl">🌐</span>
              <p className="text-xs text-center px-4">
                Enter a URL above to embed a website
                <br />
                <span className="text-gray-300">Works with localhost URLs too</span>
              </p>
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
