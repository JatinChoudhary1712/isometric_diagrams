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
  baseTop: ['#ffffff', '#eef1f6'],
  pinstripe: '#c9ced6',
  highlight: '#ffffff',
  shadow: '#2b323b',
  outline: '#565d67',
  plinthTop: ['#ffffff', '#edf1f6'],
  plinthLeft: '#f2f4f8',
  plinthRight: '#dce1e8',
  frameFront: ['#f9fafc', '#eaedf2'],
  frameTop: '#ffffff',
  frameSide: ['#dfe4eb', '#cbd2dc'],
  paneBg: ['#ffffff', '#f2f5f9'],
  paneBorder: '#7d8694',
  lineIdle: '#c8cfd9',
  lineActive: '#343B44',
  focusBand: '#eef5f0',
  shutterFrame: ['#f7f9fc', '#e4e9f0'],
  shutterEdge: '#cfd6e0',
  glassFill: '#dbe6f2',
  glassShine: '#ffffff',
  hinge: '#8f98a6',
  ledIdle: '#9ca5b2',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  baseTop: ['#383838', '#2b2b2b'],
  pinstripe: '#606060',
  highlight: '#ffffff',
  shadow: '#000',
  outline: '#a8a8a8',
  plinthTop: ['#454952', '#353941'],
  plinthLeft: '#32363e',
  plinthRight: '#24272d',
  frameFront: ['#40454e', '#30343c'],
  frameTop: '#4c525c',
  frameSide: ['#2c3038', '#202329'],
  paneBg: ['#232830', '#1a1e24'],
  paneBorder: '#7c8490',
  lineIdle: '#525a66',
  lineActive: '#e6ebf2',
  focusBand: '#203229',
  shutterFrame: ['#464c56', '#333840'],
  shutterEdge: '#262a31',
  glassFill: '#4d6078',
  glassShine: '#dce6f2',
  hinge: '#7a8391',
  ledIdle: '#6b7380',
  lamp: '#00ff66',
  activeLamp: '#66ff99'
}

type Palette = typeof light

function BasePlate({ width, height, corner, palette, topFill, pinstripe, highlight, isDark }: {
  width: number, height: number, corner: number, palette: string[], topFill: string,
  pinstripe: string, highlight: string, isDark: boolean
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

  const topPath = `M${edge} 0${frontRight(0)}${frontLeft(0)}
      Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
      L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
      L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`

  return <g stroke={outline} strokeWidth="2.3" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={topFill ?? top} d={topPath}/>
    <path transform="scale(.986)" fill="none" stroke={highlight} strokeOpacity={isDark ? '.08' : '.72'} strokeWidth="1.2" d={topPath}/>
    <path transform="scale(.945)" fill="none" stroke={pinstripe} strokeWidth="1.5" d={topPath}/>
  </g>
}

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.9, rimHighlight }: {
  aC: number, bC: number, ha: number, hb: number, c0: number, c1: number, r: number,
  top: string, left: string, right: string, outline: string, strokeWidth?: number, rimHighlight?: string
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

  const topHighlight =
    `M${pt(a0 + r, b0, c1 - .8)}L${pt(a1 - r, b0, c1 - .8)}Q${pt(a1, b0, c1 - .8)} ${pt(a1, b0 + r, c1 - .8)}
     L${pt(a1, b1 - r, c1 - .8)}`

  return <g stroke={outline} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round">
    <path fill={left} stroke="none" d={leftWall}/>
    <path fill={right} stroke="none" d={rightWall}/>
    <path fill="none" d={outerRim}/>
    <path fill={top} d={buildTopLoop(c1)}/>
    {rimHighlight && <path fill="none" stroke={rimHighlight} strokeWidth="1.05" d={topHighlight}/>}
  </g>
}

// 8 token lines in the scrolling context window (16px pitch, 128px seamless loop)
const tokenLines: { w1: number, gap?: number, w2?: number }[] = [
  { w1: 62 },
  { w1: 42, gap: 7, w2: 28 },
  { w1: 74 },
  { w1: 52, gap: 7, w2: 20 },
  { w1: 68 },
  { w1: 36, gap: 7, w2: 34 },
  { w1: 58 },
  { w1: 46, gap: 7, w2: 24 }
]

const linePitch = 16
const loopHeight = tokenLines.length * linePitch // 128
const focusY = -10

function ScrollingTokenLine({ index, spec, progress, colors, glowFilterId }: {
  index: number,
  spec: { w1: number, gap?: number, w2?: number },
  progress: MotionValue<number>,
  colors: Palette,
  glowFilterId: string
}) {
  const y = useTransform(progress, p => {
    const raw = (index * linePitch - p * loopHeight) % loopHeight
    const wrapped = ((raw + loopHeight) % loopHeight) - loopHeight / 2 + 8
    return wrapped
  })

  // Smooth bell activation when the line passes through the active context focus band
  const active = useTransform(y, v => {
    const dist = Math.abs(v - focusY)
    if (dist >= 20) return 0
    const t = 1 - dist / 20
    return t * t * (3 - 2 * t)
  })
  const haloOpacity = useTransform(active, a => a * .55)
  const translate = useTransform(y, v => `translate(0px, ${v.toFixed(2)}px)`)

  const x0 = -38
  const x1 = spec.gap && spec.w2 ? x0 + spec.w1 + spec.gap : 0

  return <motion.g style={{ transform: translate }}>
    {/* Idle soft-grey token segments */}
    <rect x={x0} y="-3.2" width={spec.w1} height="6.4" rx="3.2" fill={colors.lineIdle}/>
    {spec.gap && spec.w2 && (
      <rect x={x1} y="-3.2" width={spec.w2} height="6.4" rx="3.2" fill={colors.lineIdle}/>
    )}

    {/* Active charcoal highlight overlay */}
    <motion.g style={{ opacity: active }}>
      <rect x={x0} y="-3.2" width={spec.w1} height="6.4" rx="3.2" fill={colors.lineActive}/>
      {spec.gap && spec.w2 && (
        <rect x={x1} y="-3.2" width={spec.w2} height="6.4" rx="3.2" fill={colors.activeLamp}/>
      )}
      {/* Glowing neon green context cursor pill at left margin */}
      <rect x="-45.5" y="-4" width="4" height="8" rx="2" fill={colors.activeLamp}/>
    </motion.g>
    <motion.rect x="-46.5" y="-5" width="6" height="10" rx="3" fill={colors.lamp}
      filter={`url(#${glowFilterId})`} style={{ opacity: haloOpacity }}/>
  </motion.g>
}

// Isometric hinged casement glass shutter anchored flush to the exact recessed pane jamb edge
function CasementShutter({ side, angle, colors, frameFill, isDark }: {
  side: 'left' | 'right',
  angle: MotionValue<number>,
  colors: Palette,
  frameFill: string,
  isDark: boolean
}) {
  // Exact left/right jamb edges and vertical span of the recessed window pane (x: ±50, y: ±63 around cMid=94)
  const aHinge = side === 'left' ? -50 : 50
  const bHinge = 2
  const cBot = 31
  const cTop = 157
  const width = 40
  const thick = 4.2
  const pad = 6

  const compute = (deg: number) => {
    const rad = (deg * Math.PI) / 180
    const cos = Math.cos(rad)
    const sin = Math.sin(rad)
    const dirA = side === 'left' ? cos : -cos
    const dirB = -sin
    // Perpendicular thickness normal pointing strictly backward into +b (matching isometric depth)
    const normA = side === 'left' ? -sin : sin
    const normB = -cos

    const a1 = aHinge + width * dirA
    const b1 = bHinge + width * dirB

    // Front face of the shutter frame
    const front = boxFace(aHinge, bHinge, cBot, a1, b1, cBot, a1, b1, cTop, aHinge, bHinge, cTop)

    // Extruded top edge + outer vertical edge for crisp 3D thickness flush into the jamb
    const aHBack = aHinge + thick * normA
    const bHBack = bHinge + thick * normB
    const a1Back = a1 + thick * normA
    const b1Back = b1 + thick * normB
    const topEdge = boxFace(aHinge, bHinge, cTop, a1, b1, cTop, a1Back, b1Back, cTop, aHBack, bHBack, cTop)
    const outerEdge = boxFace(a1, b1, cBot, a1Back, b1Back, cBot, a1Back, b1Back, cTop, a1, b1, cTop)

    // Inner recessed glass pane
    const gA0 = aHinge + pad * dirA
    const gB0 = bHinge + pad * dirB
    const gA1 = aHinge + (width - pad) * dirA
    const gB1 = bHinge + (width - pad) * dirB
    const gBot = cBot + pad + 1
    const gTop = cTop - pad - 1
    const glass = boxFace(gA0, gB0, gBot, gA1, gB1, gBot, gA1, gB1, gTop, gA0, gB0, gTop)

    // Two diagonal specular glass reflection streaks strictly inside the glass pane
    const lerpP = (u: number, v: number) =>
      pt(gA0 + (gA1 - gA0) * u, gB0 + (gB1 - gB0) * u, gBot + (gTop - gBot) * v)
    const shine1 = `M${lerpP(.18, .82)}L${lerpP(.62, .48)}`
    const shine2 = `M${lerpP(.28, .58)}L${lerpP(.80, .18)}`
    const rim = `M${pt(aHinge, bHinge, cTop - 1)}L${pt(a1, b1, cTop - 1)}`

    return { front, topEdge, outerEdge, glass, shine1, shine2, rim }
  }

  const topEdgeD = useTransform(angle, d => compute(d).topEdge)
  const outerEdgeD = useTransform(angle, d => compute(d).outerEdge)
  const frontD = useTransform(angle, d => compute(d).front)
  const glassD = useTransform(angle, d => compute(d).glass)
  const shine1D = useTransform(angle, d => compute(d).shine1)
  const shine2D = useTransform(angle, d => compute(d).shine2)
  const rimD = useTransform(angle, d => compute(d).rim)

  const hingeHeights = [cBot + 24, cTop - 24]

  return <g strokeLinejoin="round" strokeLinecap="round">
    {/* 3D thickness edges behind the sash */}
    <motion.path d={topEdgeD} fill={colors.frameTop} stroke={colors.outline} strokeWidth="1.55"/>
    <motion.path d={outerEdgeD} fill={colors.shutterEdge} stroke={colors.outline} strokeWidth="1.55"/>
    {/* Main shutter sash anchored flush on the jamb edge */}
    <motion.path d={frontD} fill={frameFill} stroke={colors.outline} strokeWidth="1.85"/>
    {/* Translucent glass pane */}
    <motion.path d={glassD} fill={colors.glassFill} fillOpacity={isDark ? '.42' : '.56'}
      stroke={colors.paneBorder} strokeWidth="1.35"/>
    {/* Crisp diagonal glass specular lines */}
    <motion.path d={shine1D} fill="none" stroke={colors.glassShine} strokeWidth="3" opacity={isDark ? '.36' : '.78'}/>
    <motion.path d={shine2D} fill="none" stroke={colors.glassShine} strokeWidth="2" opacity={isDark ? '.24' : '.62'}/>
    {/* Top rim highlight */}
    <motion.path d={rimD} fill="none" stroke={colors.highlight} strokeWidth="1" opacity={isDark ? '.18' : '.72'}/>
    {/* 2 crisp cylindrical hinge knuckles mounted directly on the jamb hinge axis */}
    {hingeHeights.map(c => {
      const [hx, hy] = proj(aHinge, bHinge, c)
      return <g key={c}>
        <path d={`M${(hx - 3.1).toFixed(2)} ${(hy - 6.5).toFixed(2)}V${(hy + 6.5).toFixed(2)}A3.1 1.6 0 0 0 ${(hx + 3.1).toFixed(2)} ${(hy + 6.5).toFixed(2)}V${(hy - 6.5).toFixed(2)}Z`}
          fill={colors.hinge} stroke={colors.outline} strokeWidth="1.15"/>
        <ellipse cx={hx} cy={hy - 6.5} rx="3.1" ry="1.6"
          fill={colors.frameTop} stroke={colors.outline} strokeWidth="1.1"/>
        <line x1={hx - 1.1} y1={hy - 4.5} x2={hx - 1.1} y2={hy + 5}
          stroke={colors.highlight} strokeWidth="1" opacity={isDark ? '.28' : '.65'}/>
      </g>
    })}
  </g>
}

const cycleDuration = 5000

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.85 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type ContextWindowProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function ContextWindow({ theme = 'system', paused = false, style, ...props }: ContextWindowProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const isDarkTheme = theme === 'system' ? prefersDark : theme === 'dark'
  const colors = isDarkTheme ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start at a balanced frame with shutters cleanly open and a line highlighted in focus
  const progress = useMotionValue(.18)
  const hovering = useMotionValue(0)

  // Smooth shutter breathing between 147° and 157° (cleanly open outward toward viewer without overhanging plinth)
  const shutterAngle = useTransform(progress, p => 152 + 5 * Math.sin(p * Math.PI * 2))

  // Status LED pulses gently as each line scrolls into the active focus zone
  const ledPulse = useTransform(progress, p => .42 + .58 * (0.5 + 0.5 * Math.sin(p * Math.PI * 16)))
  const ledHaloOpacity = useTransform(ledPulse, v => v * .55)

  // Upright rounded window frame projected in the (a, c) vertical plane at bFront = 2
  const bFront = 2
  const cMid = 94
  const [cx, cy] = proj(0, bFront, cMid)

  const depthB = 26
  const ox = depthB
  const oy = -depthB * 2 * slope
  const hw = 64
  const hh = 78
  const r = 13

  // Exact circular-arc tangents matching <rect rx={r}> along extrusion vector (ox, oy)
  const vLen = Math.hypot(ox, oy)
  const nx = -oy / vLen
  const ny = ox / vLen
  const tlX = -hw + r - nx * r
  const tlY = -hh + r - ny * r
  const brX = hw - r + nx * r
  const brY = hh - r + ny * r
  const trX = hw - r + nx * r
  const trY = -hh + r - ny * r

  const frameOuterShell =
    `M${tlX.toFixed(2)} ${tlY.toFixed(2)}` +
    `L${(tlX + ox).toFixed(2)} ${(tlY + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(-hw + r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `L${(hw - r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(hw + ox).toFixed(2)} ${(-hh + r + oy).toFixed(2)}` +
    `L${(hw + ox).toFixed(2)} ${(hh - r + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(brX + ox).toFixed(2)} ${(brY + oy).toFixed(2)}` +
    `L${brX.toFixed(2)} ${brY.toFixed(2)}` +
    `L${(-hw + r).toFixed(2)} ${hh}Z`

  const frameTopHighlight =
    `M${tlX.toFixed(2)} ${tlY.toFixed(2)}` +
    `L${(tlX + ox).toFixed(2)} ${(tlY + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(-hw + r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `L${(hw - r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(trX + ox).toFixed(2)} ${(trY + oy).toFixed(2)}` +
    `L${trX.toFixed(2)} ${trY.toFixed(2)}` +
    `A${r} ${r} 0 0 0 ${hw - r} ${-hh}` +
    `L${-hw + r} ${-hh}` +
    `A${r} ${r} 0 0 0 ${tlX.toFixed(2)} ${tlY.toFixed(2)}Z`

  const cornerBevelRight = `M${trX.toFixed(2)} ${trY.toFixed(2)}L${(trX + ox).toFixed(2)} ${(trY + oy).toFixed(2)}`

  const baseTopId = `cw-btop-${uid}`
  const plinthTopId = `cw-ptop-${uid}`
  const frameFrontId = `cw-ffront-${uid}`
  const frameSideId = `cw-fside-${uid}`
  const paneBgId = `cw-pane-${uid}`
  const shutterGradId = `cw-shutter-${uid}`
  const paneClipId = `cw-pclip-${uid}`
  const shadowFilterId = `cw-shd-${uid}`
  const glowFilterId = `cw-glow-${uid}`
  const rimLight = isDarkTheme ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)'

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric context window with scrolling token lines and open glass casement shutters"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTop[0]}/>
        <stop offset="100%" stopColor={colors.baseTop[1]}/>
      </linearGradient>
      <linearGradient id={plinthTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthTop[0]}/>
        <stop offset="100%" stopColor={colors.plinthTop[1]}/>
      </linearGradient>
      <linearGradient id={frameFrontId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.frameFront[0]}/>
        <stop offset="100%" stopColor={colors.frameFront[1]}/>
      </linearGradient>
      <linearGradient id={frameSideId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.frameSide[0]}/>
        <stop offset="100%" stopColor={colors.frameSide[1]}/>
      </linearGradient>
      <linearGradient id={paneBgId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.paneBg[1]}/>
        <stop offset="18%" stopColor={colors.paneBg[0]}/>
        <stop offset="100%" stopColor={colors.paneBg[1]}/>
      </linearGradient>
      <linearGradient id={shutterGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.shutterFrame[0]}/>
        <stop offset="100%" stopColor={colors.shutterFrame[1]}/>
      </linearGradient>
      <clipPath id={paneClipId}>
        <rect x="-50" y="-63" width="100" height="126" rx="6.5"/>
      </clipPath>
      <filter id={shadowFilterId} x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur stdDeviation="4.5"/>
      </filter>
      <filter id={glowFilterId} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="2.8" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="context-window-art" transform="translate(330 382)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} topFill={`url(#${baseTopId})`}
        pinstripe={colors.pinstripe} highlight={colors.highlight} isDark={isDarkTheme}/>

      {/* Soft blurred contact shadow beneath plinth and open shutters */}
      <g filter={`url(#${shadowFilterId})`} opacity={isDarkTheme ? '.26' : '.10'}>
        <path fill={colors.shadow}
          d={boxFace(-84, -15, -1, 86, -15, -1, 86, 45, -1, -84, 45, -1)}/>
      </g>

      {/* Centered plinth supporting the window frame */}
      <RoundedBox aC={0} bC={15} ha={78} hb={26} c0={0} c1={16} r={10}
        top={`url(#${plinthTopId})`} left={colors.plinthLeft} right={colors.plinthRight}
        outline={colors.outline} strokeWidth={1.95} rimHighlight={rimLight}/>

      {/* Subtle contact shadow where window frame sits on plinth */}
      <path fill={colors.shadow} opacity={isDarkTheme ? '.22' : '.08'}
        d={boxFace(-66, 0, 16, 68, 0, 16, 68, 30, 16, -66, 30, 16)}/>

      {/* Upright rounded isometric window frame in the (a, c) plane */}
      <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
        {/* Extruded side & top casing shell */}
        <path fill={`url(#${frameSideId})`} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round" d={frameOuterShell}/>
        <path fill={colors.frameTop} stroke="none" d={frameTopHighlight}/>
        <path stroke={colors.outline} strokeWidth="1.25" strokeLinecap="round" opacity=".45" d={cornerBevelRight}/>

        {/* Front rounded window bezel */}
        <rect x={-hw} y={-hh} width={hw * 2} height={hh * 2} rx={r}
          fill={`url(#${frameFrontId})`} stroke={colors.outline} strokeWidth="2.1"/>
        {/* Crisp inner bezel rim highlight */}
        <rect x={-hw + 2.4} y={-hh + 2.4} width={hw * 2 - 4.8} height={hh * 2 - 4.8} rx={r - 2}
          fill="none" stroke={colors.highlight} strokeWidth="1.05" opacity={isDarkTheme ? '.14' : '.65'}/>

        {/* Recessed bright white window pane */}
        <rect x="-50" y="-63" width="100" height="126" rx="6.5"
          fill={`url(#${paneBgId})`} stroke={colors.paneBorder} strokeWidth="1.6"/>

        {/* Clipped scrolling context token lines inside the window pane */}
        <g clipPath={`url(#${paneClipId})`}>
          {/* Subtle active attention focus band */}
          <rect x="-50" y={focusY - 10} width="100" height="20" fill={colors.focusBand} opacity={isDarkTheme ? '.85' : '.9'}/>
          {/* Subtle recessed top inner shadow inside pane */}
          <rect x="-50" y="-63" width="100" height="6" fill={colors.shadow} opacity=".07"/>

          {tokenLines.map((spec, i) => (
            <ScrollingTokenLine key={i} index={i} spec={spec} progress={progress} colors={colors} glowFilterId={glowFilterId}/>
          ))}
        </g>

        {/* Tiny neon green active context indicator LED on top-right bezel */}
        <circle cx="46" cy="-70.5" r="2.6" fill={colors.ledIdle} stroke={colors.outline} strokeWidth=".9"/>
        <motion.circle cx="46" cy="-70.5" r="5.6" fill={colors.activeLamp}
          filter={`url(#${glowFilterId})`} style={{ opacity: ledHaloOpacity }}/>
        <motion.circle cx="46" cy="-70.5" r="2.6" fill={colors.activeLamp} style={{ opacity: ledPulse }}/>
      </g>

      {/* Left & right hinged casement glass shutters mounted flush on the front jambs */}
      <CasementShutter side="left" angle={shutterAngle} colors={colors} frameFill={`url(#${shutterGradId})`} isDark={isDarkTheme}/>
      <CasementShutter side="right" angle={shutterAngle} colors={colors} frameFill={`url(#${shutterGradId})`} isDark={isDarkTheme}/>
    </motion.g>
  </svg>
}
