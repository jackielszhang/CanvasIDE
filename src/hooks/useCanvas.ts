import { useCallback } from 'react'
import type { Node, Edge } from '@xyflow/react'
import { readFile, writeFile } from '../utils/fileSystem'
import { toReactFlow, toCanvasFile, parseCanvasFile, emptyCanvasFile } from '../utils/canvasFormat'

export interface UseCanvasReturn {
  loadCanvas: (dirHandle: FileSystemDirectoryHandle, filename: string) => Promise<{ nodes: Node[]; edges: Edge[] }>
  saveCanvas: (dirHandle: FileSystemDirectoryHandle, filename: string, nodes: Node[], edges: Edge[]) => Promise<void>
}

export function useCanvas(): UseCanvasReturn {
  const loadCanvas = useCallback(async (
    dirHandle: FileSystemDirectoryHandle,
    filename: string
  ): Promise<{ nodes: Node[]; edges: Edge[] }> => {
    try {
      const text = await readFile(dirHandle, filename)
      const canvasFile = parseCanvasFile(text)
      return toReactFlow(canvasFile)
    } catch {
      // File doesn't exist yet or malformed — return empty
      return toReactFlow(emptyCanvasFile())
    }
  }, [])

  const saveCanvas = useCallback(async (
    dirHandle: FileSystemDirectoryHandle,
    filename: string,
    nodes: Node[],
    edges: Edge[]
  ): Promise<void> => {
    const canvasFile = toCanvasFile(nodes, edges)
    await writeFile(dirHandle, filename, JSON.stringify(canvasFile, null, 2))
  }, [])

  return { loadCanvas, saveCanvas }
}
