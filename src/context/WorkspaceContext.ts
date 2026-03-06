import { createContext } from 'react'
import type { WorkspaceState } from '../hooks/useWorkspace'

export const WorkspaceContext = createContext<WorkspaceState | null>(null)
