import { useState, useEffect, useCallback } from 'react'
import { get, set } from 'idb-keyval'
import {
  readFile,
  writeFile,
  listFiles,
  deleteFile,
  renameFile,
} from '../utils/fileSystem'
import { emptyCanvasFile } from '../utils/canvasFormat'

const IDB_KEY = 'canvasWorkspaceHandle'
const META_FILE = '.canvas-meta.json'

interface WorkspaceMeta {
  lastCanvas: string
}

export interface WorkspaceState {
  dirHandle: FileSystemDirectoryHandle | null
  canvases: string[]
  activeCanvas: string | null
  isLoading: boolean
  openWorkspace: () => Promise<void>
  createCanvas: (name: string) => Promise<string>
  deleteCanvas: (filename: string) => Promise<void>
  renameCanvas: (oldName: string, newName: string) => Promise<void>
  setActiveCanvas: (filename: string) => Promise<void>
  refreshCanvases: () => Promise<void>
}

export function useWorkspace(): WorkspaceState {
  const [dirHandle, setDirHandle] = useState<FileSystemDirectoryHandle | null>(null)
  const [canvases, setCanvases] = useState<string[]>([])
  const [activeCanvas, setActiveCanvasState] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const listCanvases = useCallback(async (handle: FileSystemDirectoryHandle) => {
    const files = await listFiles(handle, '.canvas')
    setCanvases(files)
    return files
  }, [])

  const loadMeta = useCallback(async (handle: FileSystemDirectoryHandle): Promise<WorkspaceMeta | null> => {
    try {
      const text = await readFile(handle, META_FILE)
      return JSON.parse(text) as WorkspaceMeta
    } catch {
      return null
    }
  }, [])

  const saveMeta = useCallback(async (handle: FileSystemDirectoryHandle, meta: WorkspaceMeta) => {
    await writeFile(handle, META_FILE, JSON.stringify(meta, null, 2))
  }, [])

  // Attempt to restore workspace on mount
  useEffect(() => {
    const restore = async () => {
      setIsLoading(true)
      try {
        const stored = await get<FileSystemDirectoryHandle>(IDB_KEY)
        if (stored) {
          const permission = await stored.requestPermission({ mode: 'readwrite' })
          if (permission === 'granted') {
            setDirHandle(stored)
            const files = await listCanvases(stored)
            const meta = await loadMeta(stored)
            const last = meta?.lastCanvas
            if (last && files.includes(last)) {
              setActiveCanvasState(last)
            } else if (files.length > 0) {
              setActiveCanvasState(files[0])
            }
          }
        }
      } catch {
        // Permission denied or handle invalid — user will need to re-open
      } finally {
        setIsLoading(false)
      }
    }
    restore()
  }, [listCanvases, loadMeta])

  const openWorkspace = useCallback(async () => {
    // @ts-expect-error — showDirectoryPicker is not in all TS lib versions
    const handle = await window.showDirectoryPicker({ mode: 'readwrite' })
    await set(IDB_KEY, handle)
    setDirHandle(handle)
    const files = await listCanvases(handle)
    const meta = await loadMeta(handle)
    const last = meta?.lastCanvas
    if (last && files.includes(last)) {
      setActiveCanvasState(last)
    } else if (files.length > 0) {
      setActiveCanvasState(files[0])
    } else {
      // Create a default canvas
      const filename = 'main.canvas'
      await writeFile(handle, filename, JSON.stringify(emptyCanvasFile(), null, 2))
      await listCanvases(handle)
      setActiveCanvasState(filename)
    }
  }, [listCanvases, loadMeta])

  const refreshCanvases = useCallback(async () => {
    if (!dirHandle) return
    await listCanvases(dirHandle)
  }, [dirHandle, listCanvases])

  const createCanvas = useCallback(async (name: string): Promise<string> => {
    if (!dirHandle) throw new Error('No workspace open')
    const filename = name.endsWith('.canvas') ? name : `${name}.canvas`
    await writeFile(dirHandle, filename, JSON.stringify(emptyCanvasFile(), null, 2))
    await listCanvases(dirHandle)
    return filename
  }, [dirHandle, listCanvases])

  const deleteCanvas = useCallback(async (filename: string) => {
    if (!dirHandle) return
    await deleteFile(dirHandle, filename)
    const files = await listFiles(dirHandle, '.canvas')
    setCanvases(files)
    if (activeCanvas === filename) {
      setActiveCanvasState(files[0] ?? null)
    }
  }, [dirHandle, activeCanvas])

  const renameCanvas = useCallback(async (oldName: string, newName: string) => {
    if (!dirHandle) return
    const newFilename = newName.endsWith('.canvas') ? newName : `${newName}.canvas`
    await renameFile(dirHandle, oldName, newFilename)
    await listCanvases(dirHandle)
    if (activeCanvas === oldName) {
      setActiveCanvasState(newFilename)
    }
  }, [dirHandle, activeCanvas, listCanvases])

  const setActiveCanvas = useCallback(async (filename: string) => {
    setActiveCanvasState(filename)
    if (dirHandle) {
      await saveMeta(dirHandle, { lastCanvas: filename })
    }
  }, [dirHandle, saveMeta])

  return {
    dirHandle,
    canvases,
    activeCanvas,
    isLoading,
    openWorkspace,
    createCanvas,
    deleteCanvas,
    renameCanvas,
    setActiveCanvas,
    refreshCanvases,
  }
}
