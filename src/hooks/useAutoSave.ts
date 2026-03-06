import { useEffect, useRef, useCallback } from 'react'
import type { Node, Edge } from '@xyflow/react'

export type SaveStatus = 'idle' | 'saving' | 'saved'

interface UseAutoSaveOptions {
  nodes: Node[]
  edges: Edge[]
  enabled: boolean
  debounceMs?: number
  onSave: (nodes: Node[], edges: Edge[]) => Promise<void>
  onStatusChange: (status: SaveStatus) => void
}

export function useAutoSave({
  nodes,
  edges,
  enabled,
  debounceMs = 800,
  onSave,
  onStatusChange,
}: UseAutoSaveOptions) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isFirstRender = useRef(true)

  const forceSave = useCallback(async (n: Node[], e: Edge[]) => {
    onStatusChange('saving')
    try {
      await onSave(n, e)
      onStatusChange('saved')
    } catch (err) {
      console.error('[AutoSave] Save failed:', err)
      onStatusChange('idle')
    }
  }, [onSave, onStatusChange])

  useEffect(() => {
    if (!enabled) return
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    if (timerRef.current) clearTimeout(timerRef.current)
    onStatusChange('saving')

    timerRef.current = setTimeout(() => {
      forceSave(nodes, edges)
    }, debounceMs)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [nodes, edges, enabled, debounceMs, forceSave, onStatusChange])

  const triggerImmediateSave = useCallback((n: Node[], e: Edge[]) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    return forceSave(n, e)
  }, [forceSave])

  return { triggerImmediateSave }
}
