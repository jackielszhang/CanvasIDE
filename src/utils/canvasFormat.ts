import type { Node, Edge } from '@xyflow/react'
import { v4 as uuidv4 } from 'uuid'

// ── Obsidian-compatible .canvas file schema ──

export type CanvasNodeType = 'text' | 'image' | 'embed' | 'group'

export interface CanvasFileNode {
  id: string
  type: CanvasNodeType
  x: number
  y: number
  width: number
  height: number
  // type-specific fields
  text?: string      // text node content (HTML string from TipTap)
  url?: string       // embed or image URL
  label?: string     // optional display label
  color?: string     // optional node color
}

export interface CanvasFileEdge {
  id: string
  source: string     // fromNode in Obsidian nomenclature
  target: string     // toNode
  label?: string
}

export interface CanvasFile {
  nodes: CanvasFileNode[]
  edges: CanvasFileEdge[]
}

// Default node sizes
export const NODE_DEFAULTS = {
  text:  { width: 240, height: 120 },
  image: { width: 320, height: 240 },
  embed: { width: 480, height: 360 },
  group: { width: 480, height: 320 },
}

// ── Convert .canvas JSON → React Flow nodes/edges ──

export function toReactFlow(file: CanvasFile): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = file.nodes.map((n) => ({
    id: n.id,
    type: n.type,
    position: { x: n.x, y: n.y },
    style: { width: n.width, height: n.height },
    data: {
      text: n.text ?? '',
      url: n.url ?? '',
      label: n.label ?? '',
      color: n.color,
    },
  }))

  const edges: Edge[] = file.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label ?? '',
    type: 'smoothstep',
  }))

  return { nodes, edges }
}

// ── Convert React Flow nodes/edges → .canvas JSON ──

export function toCanvasFile(nodes: Node[], edges: Edge[]): CanvasFile {
  const fileNodes: CanvasFileNode[] = nodes.map((n) => ({
    id: n.id,
    type: (n.type ?? 'text') as CanvasNodeType,
    x: Math.round(n.position.x),
    y: Math.round(n.position.y),
    width: Math.round((n.style?.width as number) ?? NODE_DEFAULTS[n.type as CanvasNodeType]?.width ?? 240),
    height: Math.round((n.style?.height as number) ?? NODE_DEFAULTS[n.type as CanvasNodeType]?.height ?? 120),
    text: n.data.text as string | undefined,
    url: n.data.url as string | undefined,
    label: n.data.label as string | undefined,
    color: n.data.color as string | undefined,
  }))

  const fileEdges: CanvasFileEdge[] = edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: (e.label as string) ?? '',
  }))

  return { nodes: fileNodes, edges: fileEdges }
}

export function emptyCanvasFile(): CanvasFile {
  return { nodes: [], edges: [] }
}

export function parseCanvasFile(json: string): CanvasFile {
  try {
    const parsed = JSON.parse(json)
    return {
      nodes: parsed.nodes ?? [],
      edges: parsed.edges ?? [],
    }
  } catch {
    return emptyCanvasFile()
  }
}

export function newNodeId(): string {
  return uuidv4().replace(/-/g, '').slice(0, 16)
}
