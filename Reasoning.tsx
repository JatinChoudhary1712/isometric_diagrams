import { useId, useRef, useSyncExternalStore, type SVGProps } from 'react'
import { motion, useAnimationFrame, useMotionValue, useTransform, type MotionValue } from 'framer-motion'
import { useReducedMotionPreference } from './ServerTower'
import './server-tower.css'

const slope = .52

type Point = [number, number]

function useMedia(query: string) {
  return useSyncExternalStore(
    notify => {
      const media = window.matchMedia(query)
      media.addEventListener('change', notify)
      return () => media.removeEventListener('change', notify)
    },
    () => window.matchMedia(query).matches,
    () => false
  )
}

// Isometric basis matching all sibling components:
// a: front-left → front-right, b: front → back, c: up
const proj = (a: number, b: number, c = 0): Point => [a + b, (a - b) * slope - c]
const pt = (a: number, b: number, c = 0) => {
  const [x, y] = proj(a, b, c)
  return `${x.toFixed(2)} ${y.toFixed(2)}`
}
const poly = (pts: Point[]) => `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`
const boxFace = (
  a0: number, b0: number, c0: number,
  a1: number, b1: number, c1: number,
  a2: number, b2: number, c2: number,
  a3: number, b3: number, c3: number
) => poly([proj(a0, b0, c0), proj(a1, b1, c1), proj(a2, b2, c2), proj(a3, b3, c3)])

const light = {
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#686f79'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#565d67',
  plinthTopStops: ['#ffffff', '#eef2f6'],
  plinthLeftStops: ['#f6f8fb', '#e6ebf2'],
  plinthRightStops: ['#e0e5ec', '#cbd3de'],
  bevelLight: '#ffffff',
  cloudFrontStops: ['#ffffff', '#f3f6fa', '#e8edf3'],
  cloudSideStops: ['#e4e9f0', '#cfd6e0', '#b7c0cc'],
  bubbleStops: ['#ffffff', '#edf1f6', '#cfd6e0'],
  trackWell: '#d5dce5',
  trackBorder: '#aeb7c4',
  dotIdle: '#9aa4b2',
  nodeWell: '#dce2eb',
  nodeRing: '#8e98a7',
  sphereStops: ['#5a6473', '#343B44', '#21262d'],
  sphereOutline: '#242a32',
  lamp: '#00e65c',
  activeLamp: '#5aff8f',
  lampCore: '#e8fff0',
  warn: '#ef233c',
  warnBright: '#ff4d63',
  warnCore: '#ffe5e9'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  plinthTopStops: ['#4c535f', '#3c424c'],
  plinthLeftStops: ['#3c424c', '#2e333b'],
  plinthRightStops: ['#2d323a', '#1f2329'],
  bevelLight: '#757e8e',
  cloudFrontStops: ['#555d6a', '#444b56', '#383e48'],
  cloudSideStops: ['#3b414b', '#2b3038', '#1e2228'],
  bubbleStops: ['#626b7a', '#484f5b', '#2c3139'],
  trackWell: '#262b33',
  trackBorder: '#5d6674',
  dotIdle: '#6f7988',
  nodeWell: '#21262d',
  nodeRing: '#76808f',
  sphereStops: ['#7c8696', '#3e4652', '#1d2128'],
  sphereOutline: '#cfd6e0',
  lamp: '#00ff66',
  activeLamp: '#78ffab',
  lampCore: '#eafff2',
  warn: '#ff334b',
  warnBright: '#ff6678',
  warnCore: '#ffeaed'
}

function BasePlate({ width, height, corner, palette, pinstripe }: {
  width: number, height: number, corner: number, palette: string[], pinstripe: string
}) {
  const [top, left, right, outline] = palette
  const edge = width - corner / 2
  const shoulder = width - corner
  const depth = width * slope
  const rise = corner * slope
  const tip = depth - rise / 2
  const crown = depth - rise

  const frontRight = (offset: number) =>
    `Q${edge} ${offset + rise / 2} ${shoulder} ${offset + rise}
      L${corner} ${offset + crown}Q${corner / 2} ${offset + tip} 0 ${offset + tip}`
  const frontLeft = (offset: number) =>
    `Q${-corner / 2} ${offset + tip} ${-corner} ${offset + crown}
      L${-shoulder} ${offset + rise}Q${-edge} ${offset + rise / 2} ${-edge} ${offset}`

  return <g stroke={outline} strokeWidth="2.3" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={top} d={`M${edge} 0${frontRight(0)}${frontLeft(0)}
      Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
      L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
      L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`}/>
    <path transform="scale(.945)" stroke={pinstripe} strokeWidth="1.5"
      d={`M${edge} 0${frontRight(0)}${frontLeft(0)}
        Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
        L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
        L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`}/>
  </g>
}

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.9 }: {
  aC: number, bC: number, ha: number, hb: number, c0: number, c1: number, r: number,
  top: string, left: string, right: string, outline: string, strokeWidth?: number
}) {
  const buildTopLoop = (c: number) => {
    const a0 = aC - ha
    const a1 = aC + ha
    const b0 = bC - hb
    const b1 = bC + hb
    return `M${pt(a0 + r, b0, c)}L${pt(a1 - r, b0, c)}Q${pt(a1, b0, c)} ${pt(a1, b0 + r, c)}
      L${pt(a1, b1 - r, c)}Q${pt(a1, b1, c)} ${pt(a1 - r, b1, c)}
      L${pt(a0 + r, b1, c)}Q${pt(a0, b1, c)} ${pt(a0, b1 - r, c)}
      L${pt(a0, b0 + r, c)}Q${pt(a0, b0, c)} ${pt(a0 + r, b0, c)}Z`
  }

  const a0 = aC - ha
  const a1 = aC + ha
  const b0 = bC - hb
  const b1 = bC + hb
  const q = r / 4
  const h = r / 2
  const leftMid = (c: number) => pt(a0 + q, b0 + q, c)
  const frontMid = (c: number) => pt(a1 - q, b0 + q, c)
  const rightMid = (c: number) => pt(a1 - q, b1 - q, c)

  const leftWall =
    `M${leftMid(c1)}L${leftMid(c0)}Q${pt(a0 + h, b0, c0)} ${pt(a0 + r, b0, c0)}
     L${pt(a1 - r, b0, c0)}Q${pt(a1 - h, b0, c0)} ${frontMid(c0)}
     L${frontMid(c1)}Q${pt(a1 - h, b0, c1)} ${pt(a1 - r, b0, c1)}
     L${pt(a0 + r, b0, c1)}Q${pt(a0 + h, b0, c1)} ${leftMid(c1)}Z`

  const rightWall =
    `M${frontMid(c1)}L${frontMid(c0)}Q${pt(a1, b0 + h, c0)} ${pt(a1, b0 + r, c0)}
     L${pt(a1, b1 - r, c0)}Q${pt(a1, b1 - h, c0)} ${rightMid(c0)}
     L${rightMid(c1)}Q${pt(a1, b1 - h, c1)} ${pt(a1, b1 - r, c1)}
     L${pt(a1, b0 + r, c1)}Q${pt(a1, b0 + h, c1)} ${frontMid(c1)}Z`

  const outerRim =
    `M${leftMid(c1)}L${leftMid(c0)}Q${pt(a0 + h, b0, c0)} ${pt(a0 + r, b0, c0)}
     L${pt(a1 - r, b0, c0)}Q${pt(a1 - h, b0, c0)} ${frontMid(c0)}
     Q${pt(a1, b0 + h, c0)} ${pt(a1, b0 + r, c0)}
     L${pt(a1, b1 - r, c0)}Q${pt(a1, b1 - h, c0)} ${rightMid(c0)}L${rightMid(c1)}`

  return <g stroke={outline} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round">
    <path fill={left} stroke="none" d={leftWall}/>
    <path fill={right} stroke="none" d={rightWall}/>
    <path fill="none" d={outerRim}/>
    <path fill={top} d={buildTopLoop(c1)}/>
  </g>
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

function bell(p: number, start: number, peak: number, end: number) {
  if (p <= start || p >= end) return 0
  if (p < peak) return easeInOut((p - start) / (peak - start))
  return 1 - easeInOut((p - peak) / (end - peak))
}

// Stepped reasoning circuit in the cloud's local (u, v) plane:
// 1. Entry stem: start -> junction
// 2. Dead-end branch: junction -> capped dead-end stop (orb explores, hits red block, backtracks)
// 3. Valid main path: junction -> up -> across -> down -> circular conclusion node
const ENTRY_POINTS: Point[] = [
  [-58, 18],
  [-30, 18]
]
const DEAD_END_POINTS: Point[] = [
  [-30, 18],
  [-3, 18]
]
const MAIN_POINTS: Point[] = [
  [-30, 18],
  [-30, -12],
  [20, -12],
  [20, 16],
  [60, 16]
]

type Segment = { x0: number, y0: number, x1: number, y1: number, len: number }
const toSegments = (pts: Point[]): Segment[] =>
  pts.slice(0, -1).map((p0, i) => {
    const p1 = pts[i + 1]
    return { x0: p0[0], y0: p0[1], x1: p1[0], y1: p1[1], len: Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) }
  })

const MAIN_SEGMENTS = toSegments(MAIN_POINTS)
const MAIN_TOTAL_LEN = MAIN_SEGMENTS.reduce((sum, s) => sum + s.len, 0)

function pointOnSegments(segs: Segment[], totalLen: number, t: number): Point {
  const clamped = Math.max(0, Math.min(1, t))
  let dist = clamped * totalLen
  for (const s of segs) {
    if (dist <= s.len) {
      const f = s.len > 0 ? dist / s.len : 0
      return [s.x0 + (s.x1 - s.x0) * f, s.y0 + (s.y1 - s.y0) * f]
    }
    dist -= s.len
  }
  const last = segs[segs.length - 1]
  return [last.x1, last.y1]
}

// Dotted step markers along each branch
const ENTRY_DOTS = [
  { x: -58, y: 18, frac: 0 },
  { x: -48.67, y: 18, frac: 1 / 3 },
  { x: -39.33, y: 18, frac: 2 / 3 },
  { x: -30, y: 18, frac: 1 }
]
const DEAD_END_DOTS = [
  { x: -22, y: 18, frac: 8 / 27 },
  { x: -14, y: 18, frac: 16 / 27 }
]
const MAIN_DOTS = Array.from({ length: 10 }, (_, i) => {
  const frac = (i + 1) / 11
  const [x, y] = pointOnSegments(MAIN_SEGMENTS, MAIN_TOTAL_LEN, frac)
  return { x, y, frac }
})

const ENTRY_PATH = `M${ENTRY_POINTS.map(([x, y]) => `${x} ${y}`).join('L')}`
const DEAD_END_PATH = `M${DEAD_END_POINTS.map(([x, y]) => `${x} ${y}`).join('L')}`
const MAIN_PATH = `M${MAIN_POINTS.map(([x, y]) => `${x} ${y}`).join('L')}`

// Exact 4-lobe cloud silhouette in local (u, v) coordinates
// Lobes: (-58,16,r26), (-26,-12,r32), (22,-16,r38), (62,14,r28), flat base at v=42
const CLOUD_FRONT_PATH =
  'M-58 42A26 26 0 0 1 -57.94 -10.01A32 32 0 0 1 -8.44 -38.75A38 38 0 0 1 59.95 -13.93A28 28 0 0 1 62 42Z'

// Extrusion vector in local (u, v) for Δb = +26: du = +26, dv = -27.04
const DU = 26
const DV = -27.04
const CLOUD_SIDE_SHELL =
  `M-76.75 -2.02L${(-76.75 + DU).toFixed(2)} ${(-2.02 + DV).toFixed(2)}` +
  `A26 26 0 0 1 ${(-57.94 + DU).toFixed(2)} ${(-10.01 + DV).toFixed(2)}` +
  `A32 32 0 0 1 ${(-8.44 + DU).toFixed(2)} ${(-38.75 + DV).toFixed(2)}` +
  `A38 38 0 0 1 ${(59.95 + DU).toFixed(2)} ${(-13.93 + DV).toFixed(2)}` +
  `A28 28 0 0 1 ${(82.19 + DU).toFixed(2)} ${(33.4 + DV).toFixed(2)}` +
  'L82.19 33.40L62 42L-58 42Z'

function StepDot({ x, y, frac, travel, trailOpacity, glowColor, brightColor, coreColor, idleColor, glowFilterId, isDark }: {
  x: number, y: number, frac: number, travel: MotionValue<number>, trailOpacity: MotionValue<number>,
  glowColor: string, brightColor: string, coreColor: string, idleColor: string, glowFilterId: string, isDark: boolean
}) {
  const lit = useTransform(travel, t => {
    if (t < frac - 0.01) return 0
    return Math.min(1, (t - (frac - 0.01)) / 0.05)
  })
  return <g>
    <circle cx={x} cy={y} r="2.6" fill={idleColor}/>
    <motion.g style={{ opacity: trailOpacity }}>
      <motion.g style={{ opacity: lit }}>
        <circle cx={x} cy={y} r="4.4" fill={glowColor}
          opacity={isDark ? '.72' : '.55'} filter={`url(#${glowFilterId})`}/>
        <circle cx={x} cy={y} r="2.7" fill={brightColor}/>
        <circle cx={x} cy={y} r="1.15" fill={coreColor} opacity=".9"/>
      </motion.g>
    </motion.g>
  </g>
}

const cycleDuration = 6000

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type ReasoningProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function Reasoning({ theme = 'system', paused = false, style, ...props }: ReasoningProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const isDark = colors === dark
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing the orb on the valid upward path while the dead-end branch is clearly visible below
  const progress = useMotionValue(.64)
  const hovering = useMotionValue(0)

  // 6.0s backtracking reasoning timeline:
  // 0.00-0.14: start -> junction (entry stem lights neon green)
  // 0.14-0.28: explores dead-end branch to the blocked cap
  // 0.28-0.38: pauses at dead end while red stop cap pulses warning red
  // 0.38-0.50: smoothly backtracks along dead-end branch back to junction (red fades off)
  // 0.50-0.80: takes valid upward reasoning path across cloud to circular conclusion node
  // 0.80-1.00: pulses conclusion node with neon green halo, holds, resets cleanly
  const entryTravel = useTransform(progress, p => {
    if (p < .02) return 0
    if (p < .14) return easeInOut((p - .02) / .12)
    if (p < .96) return 1
    return 0
  })

  const deadTravel = useTransform(progress, p => {
    if (p < .14) return 0
    if (p < .28) return easeInOut((p - .14) / .14)
    if (p < .38) return 1
    if (p < .50) return 1 - easeInOut((p - .38) / .12)
    return 0
  })

  const mainTravel = useTransform(progress, p => {
    if (p < .50) return 0
    if (p < .80) {
      const u = (p - .50) / .30
      // Smoothly stepped traversal across the 4 main segments
      const segPos = u * 4
      const segIdx = Math.min(3, Math.floor(segPos))
      const segLocal = easeInOut(segPos - segIdx)
      const cumBefore = MAIN_SEGMENTS.slice(0, segIdx).reduce((s, seg) => s + seg.len, 0)
      return (cumBefore + MAIN_SEGMENTS[segIdx].len * segLocal) / MAIN_TOTAL_LEN
    }
    if (p < .96) return 1
    return 0
  })

  const trailOpacity = useTransform(progress, p => {
    if (p < .03) return easeInOut(p / .03)
    if (p < .90) return 1
    return Math.max(0, 1 - easeInOut((p - .90) / .07))
  })

  const deadTrailOpacity = useTransform(progress, p => {
    if (p < .14 || p > .50) return 0
    if (p < .17) return easeInOut((p - .14) / .03)
    if (p < .39) return 1
    return Math.max(0, 1 - easeInOut((p - .39) / .11))
  })

  // Crisp warning red pulse at the dead-end cap (0.26..0.44)
  const deadEndWarn = useTransform(progress, p => bell(p, .26, .33, .44))

  const entryDashOffset = useTransform(entryTravel, t => (1 - t).toFixed(4))
  const deadDashOffset = useTransform(deadTravel, t => (1 - t).toFixed(4))
  const mainDashOffset = useTransform(mainTravel, t => (1 - t).toFixed(4))

  const sphereTransform = useTransform(progress, p => {
    let sx = -58
    let sy = 18
    if (p < .14) {
      const t = p < .02 ? 0 : easeInOut((p - .02) / .12)
      sx = -58 + 28 * t
      sy = 18
    } else if (p < .28) {
      const t = easeInOut((p - .14) / .14)
      sx = -30 + 27 * t
      sy = 18
    } else if (p < .38) {
      sx = -3
      sy = 18
    } else if (p < .50) {
      const t = easeInOut((p - .38) / .12)
      sx = -3 - 27 * t
      sy = 18
    } else if (p < .80) {
      const u = (p - .50) / .30
      const segPos = u * 4
      const segIdx = Math.min(3, Math.floor(segPos))
      const segLocal = easeInOut(segPos - segIdx)
      const cumBefore = MAIN_SEGMENTS.slice(0, segIdx).reduce((s, seg) => s + seg.len, 0)
      const t = (cumBefore + MAIN_SEGMENTS[segIdx].len * segLocal) / MAIN_TOTAL_LEN
      ;[sx, sy] = pointOnSegments(MAIN_SEGMENTS, MAIN_TOTAL_LEN, t)
    } else {
      sx = 60
      sy = 16
    }
    return `matrix(1, 0, 0, 1, ${sx.toFixed(2)}, ${sy.toFixed(2)})`
  })

  const sphereOpacity = useTransform(progress, p => {
    if (p < .04) return easeInOut(p / .04)
    if (p < .90) return 1
    return Math.max(0, 1 - easeInOut((p - .90) / .07))
  })

  // Conclusion node neon green pulse upon arrival (0.78..0.96)
  const conclusionGlow = useTransform(progress, p => bell(p, .78, .86, .96))

  // Gentle weightless hover float for the 3D cloud & ascending thought bubbles
  const cloudFloat = useTransform(progress, p => {
    const dy = Math.sin(p * Math.PI * 2) * 2.6
    return `matrix(1, 0, 0, 1, 0, ${dy.toFixed(2)})`
  })
  const bubble1Float = useTransform(progress, p => {
    const dy = Math.sin(p * Math.PI * 2 - .7) * 1.4
    return `matrix(1, 0, 0, 1, 0, ${dy.toFixed(2)})`
  })
  const bubble2Float = useTransform(progress, p => {
    const dy = Math.sin(p * Math.PI * 2 - .35) * 2.0
    return `matrix(1, 0, 0, 1, 0, ${dy.toFixed(2)})`
  })

  const plinthTopGradId = `rsn-plinth-top-${uid}`
  const plinthLeftGradId = `rsn-plinth-left-${uid}`
  const plinthRightGradId = `rsn-plinth-right-${uid}`
  const cloudFrontGradId = `rsn-cloud-front-${uid}`
  const cloudSideGradId = `rsn-cloud-side-${uid}`
  const bubbleGradId = `rsn-bubble-${uid}`
  const sphereGradId = `rsn-sphere-${uid}`
  const glowFilterId = `rsn-glow-${uid}`

  const [cloudX, cloudY] = proj(0, -14, 126)
  const [b1x, b1y] = proj(-84, 14, 34)
  const [b2x, b2y] = proj(-68, 6, 58)
  const [b1sx, b1sy] = proj(-84, 14, 18)
  const [b2sx, b2sy] = proj(-68, 6, 18)
  const [csx, csy] = proj(4, 2, 18)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric reasoning 3D cloud with animated stepped circuit track and thought bubbles"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={plinthTopGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthTopStops[0]}/>
        <stop offset="100%" stopColor={colors.plinthTopStops[1]}/>
      </linearGradient>
      <linearGradient id={plinthLeftGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.plinthLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={plinthRightGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthRightStops[0]}/>
        <stop offset="100%" stopColor={colors.plinthRightStops[1]}/>
      </linearGradient>
      <linearGradient id={cloudFrontGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.cloudFrontStops[0]}/>
        <stop offset="55%" stopColor={colors.cloudFrontStops[1]}/>
        <stop offset="100%" stopColor={colors.cloudFrontStops[2]}/>
      </linearGradient>
      <linearGradient id={cloudSideGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.cloudSideStops[0]}/>
        <stop offset="55%" stopColor={colors.cloudSideStops[1]}/>
        <stop offset="100%" stopColor={colors.cloudSideStops[2]}/>
      </linearGradient>
      <radialGradient id={bubbleGradId} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor={colors.bubbleStops[0]}/>
        <stop offset="58%" stopColor={colors.bubbleStops[1]}/>
        <stop offset="100%" stopColor={colors.bubbleStops[2]}/>
      </radialGradient>
      <radialGradient id={sphereGradId} cx="34%" cy="28%" r="70%">
        <stop offset="0%" stopColor={colors.sphereStops[0]}/>
        <stop offset="52%" stopColor={colors.sphereStops[1]}/>
        <stop offset="100%" stopColor={colors.sphereStops[2]}/>
      </radialGradient>
      <filter id={glowFilterId} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="3.4"/>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="reasoning-art" transform="translate(330 392)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Multi-layered soft ambient + grounded contact shadow beneath the plinth */}
      <path fill={colors.shadow} opacity={isDark ? '.24' : '.06'}
        d={boxFace(-108, -46, 0, 110, -46, 0, 110, 46, 0, -108, 46, 0)}/>
      <path fill={colors.shadow} opacity={isDark ? '.32' : '.10'}
        d={boxFace(-100, -40, 0, 102, -40, 0, 102, 40, 0, -100, 40, 0)}/>

      {/* Raised rounded plinth along the a-axis */}
      <RoundedBox aC={0} bC={0} ha={96} hb={38} c0={0} c1={18} r={12}
        top={`url(#${plinthTopGradId})`} left={`url(#${plinthLeftGradId})`} right={`url(#${plinthRightGradId})`}
        outline={colors.outline} strokeWidth={2}/>
      {/* Crisp top-front specular rim highlight on the plinth */}
      <path d={`M${pt(-84, -37, 18)}L${pt(84, -37, 18)}`} fill="none"
        stroke={colors.bevelLight} strokeWidth="1.35" strokeLinecap="round" opacity={isDark ? '.42' : '.9'}/>

      {/* Soft projected hover shadows on the plinth top face beneath the cloud & thought bubbles */}
      <ellipse cx={csx} cy={csy} rx="64" ry="20" fill={colors.shadow} opacity={isDark ? '.28' : '.08'}
        transform={`rotate(27.5 ${csx.toFixed(2)} ${csy.toFixed(2)})`}/>
      <ellipse cx={b1sx} cy={b1sy} rx="10" ry="5.5" fill={colors.shadow} opacity={isDark ? '.26' : '.09'}/>
      <ellipse cx={b2sx} cy={b2sy} rx="12" ry="6.5" fill={colors.shadow} opacity={isDark ? '.20' : '.07'}/>

      {/* Two small ascending 3D thought bubbles at the back-left corner of the plinth */}
      <motion.g style={{ transform: bubble1Float }}>
        <circle cx={b1x} cy={b1y} r="8.5" fill={`url(#${bubbleGradId})`} stroke={colors.outline} strokeWidth="1.85"/>
        <circle cx={b1x - 2.6} cy={b1y - 2.8} r="2" fill={colors.bevelLight} opacity={isDark ? '.55' : '.95'}/>
      </motion.g>
      <motion.g style={{ transform: bubble2Float }}>
        <circle cx={b2x} cy={b2y} r="13.5" fill={`url(#${bubbleGradId})`} stroke={colors.outline} strokeWidth="1.9"/>
        <circle cx={b2x - 4.2} cy={b2y - 4.5} r="3.1" fill={colors.bevelLight} opacity={isDark ? '.52' : '.95'}/>
      </motion.g>

      {/* Thick extruded 3D isometric cloud hovering cleanly above the plinth */}
      <motion.g style={{ transform: cloudFloat }}>
        <g transform={`translate(${cloudX.toFixed(2)} ${cloudY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
          {/* Extruded 3D side & top depth shell */}
          <path d={CLOUD_SIDE_SHELL} fill={`url(#${cloudSideGradId})`} stroke={colors.outline}
            strokeWidth="2.05" strokeLinejoin="round"/>
          {/* Subtle highlight along the extruded upper lobes */}
          <path d={`M${(-57.94 + DU - 2).toFixed(2)} ${(-10.01 + DV + 3).toFixed(2)}A32 32 0 0 1 ${(-8.44 + DU - 1).toFixed(2)} ${(-38.75 + DV + 3).toFixed(2)}A38 38 0 0 1 ${(59.95 + DU - 3).toFixed(2)} ${(-13.93 + DV + 3).toFixed(2)}`}
            fill="none" stroke={colors.bevelLight} strokeWidth="1.35" strokeLinecap="round" opacity={isDark ? '.38' : '.75'}/>

          {/* Main front-left cloud face */}
          <path d={CLOUD_FRONT_PATH} fill={`url(#${cloudFrontGradId})`} stroke={colors.outline}
            strokeWidth="2.05" strokeLinejoin="round"/>
          {/* Crisp inner top-left bevel highlight on the cloud face */}
          <path d="M-55.5 -8.5A29.5 29.5 0 0 1 -8.5 -36A35.5 35.5 0 0 1 57 -12.5"
            fill="none" stroke={colors.bevelLight} strokeWidth="1.5" strokeLinecap="round" opacity={isDark ? '.45' : '.92'}/>

          {/* Recessed stepped reasoning circuit/labyrinth track + dead-end branch on the front face */}
          {/* Outer recessed channel bevels & borders (entry + dead-end + main) */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={`${ENTRY_PATH} ${DEAD_END_PATH} ${MAIN_PATH}`} stroke={colors.bevelLight} strokeWidth="12.5"
              transform="translate(0 1)" opacity={isDark ? '.28' : '.85'}/>
            <path d={`${ENTRY_PATH} ${DEAD_END_PATH} ${MAIN_PATH}`} stroke={colors.trackBorder} strokeWidth="12.2"/>
            <path d={`${ENTRY_PATH} ${DEAD_END_PATH} ${MAIN_PATH}`} stroke={colors.trackWell} strokeWidth="9.4"/>
          </g>

          {/* Traversed neon green glowing circuit path (entry stem + valid main path) */}
          <motion.g fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: trailOpacity }}>
            <motion.path d={ENTRY_PATH} pathLength={1} stroke={colors.lamp} strokeWidth="6.4" strokeDasharray="1"
              opacity={isDark ? '.65' : '.48'} filter={`url(#${glowFilterId})`}
              style={{ strokeDashoffset: entryDashOffset }}/>
            <motion.path d={ENTRY_PATH} pathLength={1} stroke={colors.activeLamp} strokeWidth="2.8" strokeDasharray="1"
              style={{ strokeDashoffset: entryDashOffset }}/>
            <motion.path d={MAIN_PATH} pathLength={1} stroke={colors.lamp} strokeWidth="6.4" strokeDasharray="1"
              opacity={isDark ? '.65' : '.48'} filter={`url(#${glowFilterId})`}
              style={{ strokeDashoffset: mainDashOffset }}/>
            <motion.path d={MAIN_PATH} pathLength={1} stroke={colors.activeLamp} strokeWidth="2.8" strokeDasharray="1"
              style={{ strokeDashoffset: mainDashOffset }}/>
          </motion.g>

          {/* Explored dead-end branch trail (glows warning red as orb hits dead end & fades on backtrack) */}
          <motion.g fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: deadTrailOpacity }}>
            <motion.path d={DEAD_END_PATH} pathLength={1} stroke={colors.warn} strokeWidth="6.2" strokeDasharray="1"
              opacity={isDark ? '.68' : '.52'} filter={`url(#${glowFilterId})`}
              style={{ strokeDashoffset: deadDashOffset }}/>
            <motion.path d={DEAD_END_PATH} pathLength={1} stroke={colors.warnBright} strokeWidth="2.8" strokeDasharray="1"
              style={{ strokeDashoffset: deadDashOffset }}/>
          </motion.g>

          {/* Dotted step markers along entry stem, dead-end branch, and valid main path */}
          {ENTRY_DOTS.map((d, i) => (
            <StepDot key={`e-${i}`} x={d.x} y={d.y} frac={d.frac} travel={entryTravel} trailOpacity={trailOpacity}
              glowColor={colors.lamp} brightColor={colors.activeLamp} coreColor={colors.lampCore}
              idleColor={colors.dotIdle} glowFilterId={glowFilterId} isDark={isDark}/>
          ))}
          {DEAD_END_DOTS.map((d, i) => (
            <StepDot key={`d-${i}`} x={d.x} y={d.y} frac={d.frac} travel={deadTravel} trailOpacity={deadTrailOpacity}
              glowColor={colors.warn} brightColor={colors.warnBright} coreColor={colors.warnCore}
              idleColor={colors.dotIdle} glowFilterId={glowFilterId} isDark={isDark}/>
          ))}
          {MAIN_DOTS.map((d, i) => (
            <StepDot key={`m-${i}`} x={d.x} y={d.y} frac={d.frac} travel={mainTravel} trailOpacity={trailOpacity}
              glowColor={colors.lamp} brightColor={colors.activeLamp} coreColor={colors.lampCore}
              idleColor={colors.dotIdle} glowFilterId={glowFilterId} isDark={isDark}/>
          ))}

          {/* Capped dead-end stop marker at (-3, 18) pulsing warning red when blocked */}
          <g transform="translate(-3 18)">
            <line x1="2.5" y1="-8.5" x2="2.5" y2="8.5" stroke={colors.bevelLight} strokeWidth="4.2"
              strokeLinecap="round" opacity={isDark ? '.28' : '.85'}/>
            <line x1="1.5" y1="-8.5" x2="1.5" y2="8.5" stroke={colors.nodeRing} strokeWidth="4" strokeLinecap="round"/>
            <motion.g style={{ opacity: deadEndWarn }}>
              <line x1="1.5" y1="-9" x2="1.5" y2="9" stroke={colors.warn} strokeWidth="7.5"
                strokeLinecap="round" opacity={isDark ? '.85' : '.7'} filter={`url(#${glowFilterId})`}/>
              <line x1="1.5" y1="-8.5" x2="1.5" y2="8.5" stroke={colors.warnBright} strokeWidth="4" strokeLinecap="round"/>
              <line x1="1.5" y1="-5.5" x2="1.5" y2="5.5" stroke={colors.warnCore} strokeWidth="1.5" strokeLinecap="round" opacity=".92"/>
            </motion.g>
          </g>

          {/* Circular conclusion node on the right */}
          <g transform="translate(60 16)">
            <circle cx="0" cy="1" r="13" fill="none" stroke={colors.bevelLight} strokeWidth="1.2" opacity={isDark ? '.32' : '.85'}/>
            <circle cx="0" cy="0" r="12.5" fill={colors.nodeWell} stroke={colors.nodeRing} strokeWidth="1.7"/>
            <circle cx="0" cy="0" r="6.5" fill="none" stroke={colors.dotIdle} strokeWidth="1.3" opacity=".6"/>
            <motion.g style={{ opacity: conclusionGlow }}>
              <circle cx="0" cy="0" r="13.5" fill={colors.lamp} fillOpacity=".35"
                stroke={colors.lamp} strokeWidth="3.2" filter={`url(#${glowFilterId})`}/>
              <circle cx="0" cy="0" r="11.5" fill={colors.lamp} fillOpacity=".24"
                stroke={colors.activeLamp} strokeWidth="2.1"/>
              <circle cx="0" cy="0" r="6.2" fill={colors.activeLamp} opacity=".85"/>
              <circle cx="0" cy="0" r="2.6" fill={colors.lampCore} opacity=".95"/>
            </motion.g>
          </g>

          {/* Glossy dark charcoal 3D reasoning sphere traveling & backtracking */}
          <motion.g style={{ transform: sphereTransform, opacity: sphereOpacity }}>
            {/* Soft contact shadow inside the recessed track */}
            <ellipse cx="1.5" cy="5.5" rx="7.5" ry="4" fill={colors.shadow} opacity={isDark ? '.45' : '.22'}/>
            {/* Subtle neon green under-glow halo (and warning red halo when blocked at dead end) */}
            <circle cx="0" cy="0" r="9.5" fill={colors.lamp} opacity={isDark ? '.30' : '.18'} filter={`url(#${glowFilterId})`}/>
            <motion.circle cx="0" cy="0" r="10.5" fill={colors.warn} filter={`url(#${glowFilterId})`}
              style={{ opacity: deadEndWarn }}/>
            {/* 3D charcoal sphere */}
            <circle cx="0" cy="0" r="8.2" fill={`url(#${sphereGradId})`} stroke={colors.sphereOutline} strokeWidth="1.4"/>
            {/* Glossy specular highlight */}
            <ellipse cx="-2.6" cy="-2.8" rx="2.7" ry="1.8" transform="rotate(-28 -2.6 -2.8)"
              fill={colors.bevelLight} opacity=".78"/>
          </motion.g>
        </g>
      </motion.g>
    </motion.g>
  </svg>
}
