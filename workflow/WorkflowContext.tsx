import { createContext, useContext } from 'react'

export interface NodeRecord {
  id: string
  gx: number
  gy: number
  scale: number
  step?: number
}

export interface WorkflowContextValue {
  theme: 'light' | 'dark'
  paused: boolean
  /** Current active sequential stage (null when all nodes run simultaneously) */
  activeStep: number | null
  stepDurationMs: number
  nodes: ReadonlyMap<string, NodeRecord>
}

export const WorkflowContext = createContext<WorkflowContextValue>({
  theme: 'light',
  paused: false,
  activeStep: null,
  stepDurationMs: 1800,
  nodes: new Map()
})

export function useWorkflow() {
  return useContext(WorkflowContext)
}
