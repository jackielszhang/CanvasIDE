import { useState, useCallback, useEffect, useRef, useContext } from 'react'
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  useReactFlow,
  ReactFlowProvider,
  type Node,
  type Edge,
  type Connection,
} from '@xyflow/react'
import { nodeTypes } from './nodes'
import { useWorkspace } from './hooks/useWorkspace'
import { useCanvas } from './hooks/useCanvas'
import { useAutoSave, type SaveStatus } from './hooks/useAutoSave'
import { WorkspaceContext } from './context/WorkspaceContext'
import { WelcomeScreen } from './components/WelcomeScreen'
import { BrowserWarning } from './components/BrowserWarning'
import { Sidebar } from './components/Sidebar'
import { Toolbar } from './components/Toolbar'
import { NodeContextMenu } from './components/NodeContextMenu'
import { NODE_DEFAULTS, newNodeId } from './utils/canvasFormat'
import { isFileSystemAccessSupported } from './utils/fileSystem'

// ── History helpers for undo/redo ──────────────────────────────────────────

const MAX_HISTORY = 50

interface HistoryEntry {
  nodes: Node[]
  edges: Edge[]
}

function useHistory() {
  const past = useRef<HistoryEntry[]>([])
  const future = useRef<HistoryEntry[]>([])

  const push = useCallback((entry: HistoryEntry) => {
    past.current = [...past.current.slice(-MAX_HISTORY + 1), entry]
    future.current = []
  }, [])

  const undo = useCallback((current: HistoryEntry): HistoryEntry | null => {
    if (past.current.length === 0) return null
    const prev = past.current[past.current.length - 1]
    past.current = past.current.slice(0, -1)
    future.current = [current, ...future.current.slice(0, MAX_HISTORY - 1)]
    return prev
  }, [])

  const redo = useCallback((current: HistoryEntry): HistoryEntry | null => {
    if (future.current.length === 0) return null
    const next = future.current[0]
    future.current = future.current.slice(1)
    past.current = [...past.current, current]
    return next
  }, [])

  return { push, undo, redo }
}

// ── Canvas view (inside ReactFlowProvider) ─────────────────────────────────
// Reads all workspace state from context — single source of truth.

function CanvasView() {
  const workspace = useContext(WorkspaceContext)!
  const { saveCanvas } = useCanvas()

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; flowX: number; flowY: number } | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)

  const { screenToFlowPosition, setViewport, fitView } = useReactFlow()
  const { loadCanvas } = useCanvas()
  const history = useHistory()
  const historyDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Save always targets the currently active canvas from context
  const handleSave = useCallback(async (n: Node[], e: Edge[]) => {
    if (!workspace.dirHandle || !workspace.activeCanvas) return
    await saveCanvas(workspace.dirHandle, workspace.activeCanvas, n, e)
  }, [workspace.dirHandle, workspace.activeCanvas, saveCanvas])

  // Load canvas when active canvas changes
  useEffect(() => {
    if (!workspace.dirHandle || !workspace.activeCanvas) return
    setIsLoaded(false)
    loadCanvas(workspace.dirHandle, workspace.activeCanvas).then(({ nodes: n, edges: e }) => {
      setNodes(n)
      setEdges(e)
      setIsLoaded(true)
      history.push({ nodes: n, edges: e })
    })
  }, [workspace.dirHandle, workspace.activeCanvas]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-save
  const { triggerImmediateSave } = useAutoSave({
    nodes,
    edges,
    enabled: isLoaded,
    onSave: handleSave,
    onStatusChange: setSaveStatus,
  })

  // Push to history (debounced to avoid spam on rapid moves)
  const pushHistory = useCallback((n: Node[], e: Edge[]) => {
    if (historyDebounceRef.current) clearTimeout(historyDebounceRef.current)
    historyDebounceRef.current = setTimeout(() => {
      history.push({ nodes: n, edges: e })
    }, 300)
  }, [history])

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => {
      const updated = addEdge({ ...params, type: 'smoothstep' }, eds)
      pushHistory(nodes, updated)
      return updated
    })
  }, [setEdges, nodes, pushHistory])

  // Double-click on canvas background → context menu
  const onPaneDoubleClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY })
    setContextMenu({ x: e.clientX, y: e.clientY, flowX: flowPos.x, flowY: flowPos.y })
  }, [screenToFlowPosition])

  // Add node at canvas position
  const addNode = useCallback((type: 'text' | 'image' | 'embed', flowX: number, flowY: number) => {
    const defaults = NODE_DEFAULTS[type]
    const newNode: Node = {
      id: newNodeId(),
      type,
      position: { x: flowX - defaults.width / 2, y: flowY - defaults.height / 2 },
      style: { width: defaults.width, height: defaults.height },
      data: { text: '', url: '', label: '' },
    }
    setNodes((nds) => {
      const updated = [...nds, newNode]
      pushHistory(updated, edges)
      return updated
    })
  }, [setNodes, edges, pushHistory])

  // Add node via toolbar (centered in current viewport)
  const addNodeAtCenter = useCallback((type: 'text' | 'image' | 'embed') => {
    const rect = document.querySelector('.react-flow')?.getBoundingClientRect()
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
    const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2
    const flowPos = screenToFlowPosition({ x: cx, y: cy })
    addNode(type, flowPos.x, flowPos.y)
  }, [screenToFlowPosition, addNode])

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey

      if (meta && e.key === 's') {
        e.preventDefault()
        triggerImmediateSave(nodes, edges)
      }

      if (meta && !e.shiftKey && e.key === 'z') {
        e.preventDefault()
        const prev = history.undo({ nodes, edges })
        if (prev) { setNodes(prev.nodes); setEdges(prev.edges) }
      }

      if (meta && e.shiftKey && e.key === 'z') {
        e.preventDefault()
        const next = history.redo({ nodes, edges })
        if (next) { setNodes(next.nodes); setEdges(next.edges) }
      }

      if (meta && e.key === 'd') {
        e.preventDefault()
        const selected = nodes.filter((n) => n.selected)
        if (selected.length === 0) return
        const dupes: Node[] = selected.map((n) => ({
          ...n,
          id: newNodeId(),
          position: { x: n.position.x + 20, y: n.position.y + 20 },
          selected: false,
        }))
        setNodes((nds) => {
          const updated = [...nds.map((n) => ({ ...n, selected: false })), ...dupes]
          pushHistory(updated, edges)
          return updated
        })
      }

      if (meta && e.key === '0') {
        e.preventDefault()
        setViewport({ x: 0, y: 0, zoom: 1 }, { duration: 300 })
      }

      if (meta && e.shiftKey && e.key === 'f') {
        e.preventDefault()
        fitView({ duration: 300, padding: 0.1 })
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [nodes, edges, history, triggerImmediateSave, setNodes, setEdges, setViewport, fitView, pushHistory])

  // Snapshot history after node drags complete
  const handleNodesChange = useCallback((changes: Parameters<typeof onNodesChange>[0]) => {
    onNodesChange(changes)
    const hasDragStop = changes.some((c) => c.type === 'position' && 'dragging' in c && c.dragging === false)
    if (hasDragStop) {
      setTimeout(() => {
        setNodes((current) => { pushHistory(current, edges); return current })
      }, 0)
    }
  }, [onNodesChange, edges, pushHistory, setNodes])

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#FAFAFA]">
      {/* Sidebar */}
      <Sidebar
        canvases={workspace.canvases}
        activeCanvas={workspace.activeCanvas}
        onSelect={workspace.setActiveCanvas}
        onCreate={async (name) => { await workspace.createCanvas(name) }}
        onDelete={workspace.deleteCanvas}
        onRename={workspace.renameCanvas}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((v) => !v)}
      />

      {/* Canvas area */}
      <div className="flex-1 relative">
        <Toolbar
          onAddNode={addNodeAtCenter}
          saveStatus={saveStatus}
          workspaceName={workspace.dirHandle?.name ?? ''}
        />

        <div className="absolute inset-0 pt-10">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            onPaneClick={() => setContextMenu(null)}
            onPaneContextMenu={(e) => e.preventDefault()}
            onDoubleClick={onPaneDoubleClick}
            deleteKeyCode={['Backspace', 'Delete']}
            multiSelectionKeyCode="Shift"
            selectionOnDrag
            panOnDrag={[1, 2]}
            minZoom={0.1}
            maxZoom={2}
            fitView={isLoaded && nodes.length > 0}
            proOptions={{ hideAttribution: false }}
          >
            <Background variant={BackgroundVariant.Dots} color="#D1D5DB" gap={20} size={1} />
            <MiniMap style={{ background: '#F9FAFB' }} maskColor="rgba(0,0,0,0.04)" zoomable pannable />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        {contextMenu && (
          <NodeContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            onSelect={(type) => addNode(type, contextMenu.flowX, contextMenu.flowY)}
            onClose={() => setContextMenu(null)}
          />
        )}
      </div>
    </div>
  )
}

// ── Root App ──────────────────────────────────────────────────────────────

function AppInner() {
  // Single workspace instance — shared via WorkspaceContext
  const workspace = useWorkspace()

  if (!isFileSystemAccessSupported()) {
    return <BrowserWarning />
  }

  if (workspace.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <div className="text-gray-300 text-sm">Loading…</div>
      </div>
    )
  }

  if (!workspace.dirHandle) {
    return <WelcomeScreen onOpen={workspace.openWorkspace} />
  }

  if (!workspace.activeCanvas) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <div className="text-center">
          <p className="text-gray-400 text-sm mb-3">No canvas open</p>
          <button
            type="button"
            onClick={() => workspace.createCanvas('main')}
            className="text-xs text-blue-500 hover:underline"
          >
            Create a canvas
          </button>
        </div>
      </div>
    )
  }

  return (
    <WorkspaceContext.Provider value={workspace}>
      <ReactFlowProvider>
        <CanvasView />
      </ReactFlowProvider>
    </WorkspaceContext.Provider>
  )
}

export default function App() {
  return <AppInner />
}
