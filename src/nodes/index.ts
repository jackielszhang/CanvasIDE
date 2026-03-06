import type { NodeTypes } from '@xyflow/react'
import { TextNode } from './TextNode'
import { ImageNode } from './ImageNode'
import { EmbedNode } from './EmbedNode'

export const nodeTypes: NodeTypes = {
  text: TextNode,
  image: ImageNode,
  embed: EmbedNode,
}
