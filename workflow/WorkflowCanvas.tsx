import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
  type SVGProps
} from 'react'
import { WorkflowContext, useWorkflow, type NodeRecord } from './WorkflowContext'
import {
  GRID_STEP_X,
  GRID_STEP_Y,
  TILE_H,
  TILE_W,
  buildIsoConnectorPath,
  buildIsoZonePath,
  gridToScreen,
  type PortSide
} from './iso'

/* ========================== ARCHITECTURAL ZONE ========================== */

export type ZoneTint = 'blue' | 'slate' | 'green' | 'amber'

export interface ZoneProps {
  id: string
  title: string
  gx0: number
  gy0: number
  gx1: number
  gy1: number
  tint?: ZoneTint
}

const zonePalettes = {
  light: {
    blue:  { fill: '#2563eb', border: '#93c5fd', titleBg: '#eff6ff', titleInk: '#1d4ed8' },
    slate: { fill: '#475569', border: '#cbd5e1', titleBg: '#f8fafc', titleInk: '#334155' },
    green: { fill: '#059669', border: '#86efac', titleBg: '#ecfdf5', titleInk: '#047857' },
    amber: { fill: '#d97706', border: '#fcd34d', titleBg: '#fffbeb', titleInk: '#b45309' }
  },
  dark: {
    blue:  { fill: '#3b82f6', border: '#334e75', titleBg: '#172235', titleInk: '#93c5fd' },
    slate: { fill: '#64748b', border: '#384152', titleBg: '#1b2029', titleInk: '#cbd5e1' },
    green: { fill: '#10b981', border: '#215743', titleBg: '#122921', titleInk: '#6ee7b7' },
    amber: { fill: '#f59e0b', border: '#5c4620', titleBg: '#292114', titleInk: '#fcd34d' }
  }
}

export function Zone({ title, gx0, gy0, gx1, gy1, tint = 'slate' }: ZoneProps) {
  const { theme } = useWorkflow()
  const pal = zonePalettes[theme][tint]
  const { d, titlePos } = buildIsoZonePath(gx0, gy0, gx1, gy1)
  const pillW = Math.max(128, title.length * 7.2 + 24)

  return (
    <g className="wf-zone">
      <path
        d={d}
        fill={pal.fill}
        fillOpacity={theme === 'dark' ? 0.065 : 0.038}
        stroke={pal.border}
        strokeWidth={1.45}
        strokeDasharray="7 6"
        strokeLinejoin="round"
      />
      <g transform={`translate(${titlePos[0].toFixed(1)} ${titlePos[1].toFixed(1)})`}>
        <rect
          x={-pillW / 2}
          y={-11}
          width={pillW}
          height={22}
          rx={11}
          fill={pal.titleBg}
          stroke={pal.border}
          strokeWidth={1.1}
        />
        <text
          x={0}
          y={3.5}
          textAnchor="middle"
          fill={pal.titleInk}
          fontSize="10.5"
          fontWeight="700"
          letterSpacing="0.06em"
          fontFamily="Inter, system-ui, -apple-system, sans-serif"
        >
          {title.toUpperCase()}
        </text>
      </g>
    </g>
  )
}

/* ========================== ISOMETRIC NODE ========================== */

export interface NodeProps {
  id: string
  gx: number
  gy: number
  scale?: number
  /** Optional sequential workflow stage index (0-based) */
  step?: number
  /** Consistent-width label displayed below the node */
  label?: string
  children: ReactElement<{ theme?: 'light' | 'dark' | 'system'; paused?: boolean }>
}

export function Node({ gx, gy, scale = 1, step, label, children }: NodeProps) {
  const { theme, paused, activeStep } = useWorkflow()
  const [cx, cy] = gridToScreen(gx, gy)
  const w = TILE_W * scale
  const h = TILE_H * scale
  const x = cx - w * 0.5
  const y = cy - h * (380 / 611)

  const isSequential = activeStep !== null && step !== undefined
  const isActive = !isSequential || activeStep === step
  const nodePaused = paused || (isSequential && !isActive)

  const diagram = cloneElement(children, {
    theme: children.props.theme ?? theme,
    paused: children.props.paused ?? nodePaused
  })

  const labelColor = theme === 'dark' ? '#eef1f6' : '#181c22'
  const pillBg = theme === 'dark' ? 'rgba(20, 23, 28, 0.92)' : 'rgba(255, 255, 255, 0.94)'
  const pillBorder = isSequential && isActive
    ? (theme === 'dark' ? '#00ff66' : '#00d956')
    : (theme === 'dark' ? '#303642' : '#e2e6ed')

  // Consistent fixed pill width (126px) for clean blueprint alignment
  const pillW = 126

  return (
    <g
      className="wf-node"
      style={{
        opacity: isSequential && !isActive ? 0.72 : 1,
        transition: 'opacity 320ms ease'
      }}
    >
      <svg x={x} y={y} width={w} height={h} overflow="visible">
        {diagram}
      </svg>
      {label && (
        <g transform={`translate(${cx.toFixed(1)} ${(cy + 64 * scale).toFixed(1)})`}>
          <rect
            x={-pillW / 2}
            y={-11}
            width={pillW}
            height={22}
            rx={6}
            fill={pillBg}
            stroke={pillBorder}
            strokeWidth={isSequential && isActive ? 1.5 : 1}
          />
          <text
            x={0}
            y={3.5}
            textAnchor="middle"
            fill={labelColor}
            fontSize="11"
            fontWeight="600"
            fontFamily="Inter, system-ui, -apple-system, sans-serif"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  )
}

/* ========================== SEMANTIC CONNECTOR ========================== */

export type ConnectorVariant = 'normal' | 'active' | 'request' | 'background' | 'alert'

export interface ConnectProps {
  from: string
  to: string
  fromPort?: PortSide
  toPort?: PortSide
  /** Optional isometric grid waypoints to route cleanly along aisles */
  via?: { gx: number; gy: number }[]
  /** Subtle edge label revealed on hover */
  label?: string
  /** Semantic connector design system variant */
  variant?: ConnectorVariant
  /** Sequential workflow stage index (0-based) */
  step?: number
  /** Packet travel duration in seconds */
  duration?: number
}

const connectorTokens = {
  light: {
    normal:     { stroke: '#cbd5e1', packet: '#94a3b8', dashed: false },
    active:     { stroke: '#00c853', packet: '#39ff14', dashed: false },
    request:    { stroke: '#2563eb', packet: '#60a5fa', dashed: false },
    background: { stroke: '#7c3aed', packet: '#a78bfa', dashed: true },
    alert:      { stroke: '#ef233c', packet: '#ff4d63', dashed: false }
  },
  dark: {
    normal:     { stroke: '#3a414e', packet: '#64748b', dashed: false },
    active:     { stroke: '#00e65c', packet: '#66ff99', dashed: false },
    request:    { stroke: '#60a5fa', packet: '#93c5fd', dashed: false },
    background: { stroke: '#a78bfa', packet: '#c4b5fd', dashed: true },
    alert:      { stroke: '#ff4d63', packet: '#ff7588', dashed: false }
  }
}

export function Connect({
  from,
  to,
  fromPort,
  toPort,
  via,
  label,
  variant = 'active',
  step,
  duration
}: ConnectProps) {
  const uid = useId().replace(/:/g, '')
  const { theme, paused, activeStep, stepDurationMs, nodes } = useWorkflow()
  const [hovered, setHovered] = useState(false)

  const source = nodes.get(from)
  const target = nodes.get(to)
  if (!source || !target) return null

  const { d, labelPos, endAngle, endPoint } = buildIsoConnectorPath(source, target, fromPort, toPort, via)
  const isSequential = activeStep !== null && step !== undefined
  const isLive = !isSequential || activeStep === step

  const activeToken = connectorTokens[theme][variant]
  const mutedToken = connectorTokens[theme].normal
  const strokeColor = isLive || hovered ? activeToken.stroke : mutedToken.stroke
  const isDashed = activeToken.dashed

  const pathId = `wf-path-${uid}`
  const glowId = `wf-glow-${uid}`
  const travelSec = duration ?? Math.max(1.2, (stepDurationMs / 1000) * 0.85)

  const pillBg = theme === 'dark' ? '#181c24' : '#ffffff'
  const pillBorder = activeToken.stroke
  const labelColor = theme === 'dark' ? '#eef1f6' : '#181c22'

  return (
    <g
      className="wf-connect"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ cursor: label ? 'pointer' : 'default' }}
    >
      <defs>
        <filter id={glowId} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Wide invisible hit target for effortless label hover */}
      <path d={d} fill="none" stroke="transparent" strokeWidth={14} />

      {/* Main rounded isometric connector (1.75px width) */}
      <path
        id={pathId}
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth={isLive || hovered ? 2 : 1.5}
        strokeDasharray={isDashed ? '6 5' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={isLive || hovered ? 0.95 : 0.62}
        style={{ transition: 'stroke 260ms ease, opacity 260ms ease' }}
      />

      {/* Synchronized traveling data packet (runs only when this stage is active) */}
      {isLive && !paused && variant !== 'normal' && (
        <g filter={`url(#${glowId})`}>
          <circle r={4} fill={activeToken.packet}>
            <animateMotion dur={`${travelSec.toFixed(2)}s`} repeatCount="indefinite" rotate="auto">
              <mpath href={`#${pathId}`} />
            </animateMotion>
          </circle>
          <circle r={2} fill="#ffffff">
            <animateMotion dur={`${travelSec.toFixed(2)}s`} repeatCount="indefinite" rotate="auto">
              <mpath href={`#${pathId}`} />
            </animateMotion>
          </circle>
        </g>
      )}

      {/* Clean directional arrowhead */}
      <g transform={`translate(${endPoint[0].toFixed(1)} ${endPoint[1].toFixed(1)}) rotate(${endAngle.toFixed(1)})`}>
        <path
          d="M-8 -3.8 L0 0 L-8 3.8 Z"
          fill={strokeColor}
          opacity={isLive || hovered ? 0.98 : 0.65}
        />
      </g>

      {/* Subtle hover-only edge label (keeps blueprint uncluttered) */}
      {label && hovered && (
        <g transform={`translate(${labelPos[0].toFixed(1)} ${labelPos[1].toFixed(1)})`} pointerEvents="none">
          <rect
            x={-(label.length * 3.5 + 10)}
            y={-10}
            width={label.length * 7 + 20}
            height={19}
            rx={9.5}
            fill={pillBg}
            stroke={pillBorder}
            strokeWidth={1.2}
          />
          <text
            x={0}
            y={3}
            textAnchor="middle"
            fill={labelColor}
            fontSize="10"
            fontWeight="600"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  )
}

/* ========================== WORKFLOW CANVAS ========================== */

export interface WorkflowCanvasProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  theme?: 'light' | 'dark'
  paused?: boolean
  showGrid?: boolean
  /** Enable sequential stage-by-stage data-flow synchronization */
  sequential?: boolean
  /** Total number of sequential stages (0 .. totalSteps - 1) */
  totalSteps?: number
  /** Milliseconds per sequential stage (default 1800) */
  stepDurationMs?: number
  /** Optional callback whenever the active stage advances */
  onStepChange?: (step: number) => void
  padding?: number
  children: ReactNode
}

export function WorkflowCanvas({
  theme = 'light',
  paused = false,
  showGrid = true,
  sequential = false,
  totalSteps = 8,
  stepDurationMs = 1800,
  onStepChange,
  padding = 110,
  style,
  children,
  ...props
}: WorkflowCanvasProps) {
  const uid = useId().replace(/:/g, '')
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!sequential || paused || totalSteps <= 1) return
    const timer = window.setInterval(() => {
      setStep(prev => {
        const next = (prev + 1) % totalSteps
        onStepChange?.(next)
        return next
      })
    }, stepDurationMs)
    return () => window.clearInterval(timer)
  }, [sequential, paused, totalSteps, stepDurationMs, onStepChange])

  const nodeMap = new Map<string, NodeRecord>()
  const zoneElements: ReactElement<ZoneProps>[] = []
  const nodeElements: ReactElement<NodeProps>[] = []
  const connectElements: ReactElement<ConnectProps>[] = []

  Children.forEach(children, child => {
    if (!isValidElement(child)) return
    if (child.type === Zone) {
      zoneElements.push(child as ReactElement<ZoneProps>)
    } else if (child.type === Node) {
      const p = child.props as NodeProps
      nodeMap.set(p.id, { id: p.id, gx: p.gx, gy: p.gy, scale: p.scale ?? 1, step: p.step })
      nodeElements.push(child as ReactElement<NodeProps>)
    } else if (child.type === Connect) {
      connectElements.push(child as ReactElement<ConnectProps>)
    }
  })

  // Depth-sort nodes back-to-front by ascending screen Y (gx - gy)
  const sortedNodes = [...nodeElements].sort(
    (a, b) => (a.props.gx - a.props.gy) - (b.props.gx - b.props.gy)
  )

  // Compute tight responsive viewBox around all nodes & zones
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  nodeMap.forEach(({ gx, gy, scale }) => {
    const [cx, cy] = gridToScreen(gx, gy)
    const hw = (TILE_W * scale) / 2
    minX = Math.min(minX, cx - hw)
    maxX = Math.max(maxX, cx + hw)
    minY = Math.min(minY, cy - 120 * scale)
    maxY = Math.max(maxY, cy + 100 * scale)
  })
  if (!Number.isFinite(minX)) {
    minX = -300; maxX = 300; minY = -200; maxY = 200
  }

  const vbX = Math.floor(minX - padding)
  const vbY = Math.floor(minY - padding * 0.9)
  const vbW = Math.ceil(maxX - minX + padding * 2)
  const vbH = Math.ceil(maxY - minY + padding * 1.8)

  const gridId = `wf-grid-${uid}`
  const dotColor = theme === 'dark' ? '#2c323d' : '#dde3ec'

  return (
    <WorkflowContext.Provider
      value={{
        theme,
        paused,
        activeStep: sequential ? step : null,
        stepDurationMs,
        nodes: nodeMap
      }}
    >
      <svg
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        fill="none"
        width="100%"
        style={{ display: 'block', ...style }}
        {...props}
      >
        {showGrid && (
          <defs>
            <pattern
              id={gridId}
              width={GRID_STEP_X / 2}
              height={GRID_STEP_Y}
              patternUnits="userSpaceOnUse"
            >
              <circle cx={0} cy={0} r={1.3} fill={dotColor} />
              <circle cx={GRID_STEP_X / 4} cy={GRID_STEP_Y / 2} r={1.3} fill={dotColor} />
            </pattern>
          </defs>
        )}

        {showGrid && (
          <rect x={vbX} y={vbY} width={vbW} height={vbH} fill={`url(#${gridId})`} />
        )}

        {/* Layer 1: Architectural zone dashed boundaries */}
        <g className="wf-zones">{zoneElements}</g>

        {/* Layer 2: Semantic rounded isometric connectors & packets */}
        <g className="wf-wires">{connectElements}</g>

        {/* Layer 3: Depth-sorted isometric diagram nodes */}
        <g className="wf-nodes">{sortedNodes}</g>
      </svg>
    </WorkflowContext.Provider>
  )
}
