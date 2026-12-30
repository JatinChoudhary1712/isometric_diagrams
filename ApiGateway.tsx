import { useRef, useSyncExternalStore, type SVGProps } from 'react'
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
  track: '#d6dbe2',
  trackOutline: '#b8c0ca',
  archFront: '#f6f7f9',
  archTop: '#ffffff',
  archSide: '#dde1e6',
  archInner: '#d2d7df',
  archInnerTop: '#c4cad3',
  headerBg: '#3c434d',
  headerText: '#f0f3f7',
  ledIdle: '#bdc4ce',
  packetTop: '#565e69',
  packetLeft: '#3a414b',
  packetRight: '#24282f',
  packetStrip: '#e4e8ee',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  track: '#3d4249',
  trackOutline: '#565d67',
  archFront: '#383838',
  archTop: '#454545',
  archSide: '#262626',
  archInner: '#212429',
  archInnerTop: '#1a1d21',
  headerBg: '#1c2026',
  headerText: '#eff2f6',
  ledIdle: '#5a6069',
  packetTop: '#6b737e',
  packetLeft: '#4c525c',
  packetRight: '#30353c',
  packetStrip: '#d6dbe2',
  lamp: '#00ff66',
  activeLamp: '#66ff99'
}

type Palette = typeof light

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

// Arch geometry constants in (a, b, c)
const archOuterA = 78
const archInnerA = 46
const archB0 = -18
const archB1 = 20
const archTopC = 186
const doorTopC = 104
const outerR = 24
const innerR = 11

function archProfilePath(b: number) {
  return `M${pt(-archOuterA, b, 0)}L${pt(-archOuterA, b, archTopC - outerR)}
    Q${pt(-archOuterA, b, archTopC)} ${pt(-archOuterA + outerR, b, archTopC)}
    L${pt(archOuterA - outerR, b, archTopC)}
    Q${pt(archOuterA, b, archTopC)} ${pt(archOuterA, b, archTopC - outerR)}
    L${pt(archOuterA, b, 0)}
    L${pt(archInnerA, b, 0)}
    L${pt(archInnerA, b, doorTopC - innerR)}
    Q${pt(archInnerA, b, doorTopC)} ${pt(archInnerA - innerR, b, doorTopC)}
    L${pt(-archInnerA + innerR, b, doorTopC)}
    Q${pt(-archInnerA, b, doorTopC)} ${pt(-archInnerA, b, doorTopC - innerR)}
    L${pt(-archInnerA, b, 0)}Z`
}

const bStart = -98
const bEnd = 98

function samplePacketB(p: number) {
  return bStart + (bEnd - bStart) * p
}

function scanAmount(p: number) {
  const b = samplePacketB(p)
  const dist = Math.abs(b)
  if (dist > 34) return 0
  return Math.max(0, 1 - dist / 34)
}

function PacketCube({ progress, layer, colors }: {
  progress: MotionValue<number>, layer: 'front' | 'back', colors: Palette
}) {
  const transform = useTransform(progress, p => {
    const b = samplePacketB(p)
    const [x, y] = proj(0, b, 0)
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })

  const opacity = useTransform(progress, p => {
    const b = samplePacketB(p)
    // Split cleanly at the arch front threshold (b = -18) so the cube travels *through* the arch.
    const inLayer = layer === 'front' ? b <= archB0 + 2 : b > archB0 + 2
    if (!inLayer) return 0
    if (p < .08) return p / .08
    if (p > .90) return Math.max(0, (1 - p) / .10)
    return 1
  })

  const verifiedGlow = useTransform(progress, p => (samplePacketB(p) > 8 ? 1 : 0))

  const s = 18
  const h = 36
  return <motion.g style={{ transform, opacity }}>
    {/* Soft drop shadow on track */}
    <ellipse cx="0" cy="4" rx="28" ry="15" fill={colors.shadow} opacity=".16"/>
    {/* Isometric API request cube */}
    <g stroke={colors.outline} strokeWidth="1.6" strokeLinejoin="round">
      <path fill={colors.packetLeft} d={boxFace(-s, -s, 0, s, -s, 0, s, -s, h, -s, -s, h)}/>
      <path fill={colors.packetRight} d={boxFace(s, -s, 0, s, s, 0, s, s, h, s, -s, h)}/>
      <path fill={colors.packetTop} d={boxFace(-s, -s, h, s, -s, h, s, s, h, -s, s, h)}/>
    </g>
    {/* Subtle top bevel highlight */}
    <path fill="none" stroke={colors.packetStrip} strokeWidth="1" opacity=".28"
      d={boxFace(-s + 3, -s + 3, h, s - 3, -s + 3, h, s - 3, s - 3, h, -s + 3, s - 3, h)}/>
    {/* Front request indicator bar */}
    <path stroke={colors.packetStrip} strokeWidth="4" strokeLinecap="round"
      d={`M${pt(-9, -s, h * .46)}L${pt(9, -s, h * .46)}`}/>
    {/* Bright green verified top strip once packet passes through the gateway */}
    <motion.path stroke={colors.activeLamp} strokeWidth="4" strokeLinecap="round"
      d={`M${pt(-9, -s, h * .46)}L${pt(9, -s, h * .46)}`} style={{ opacity: verifiedGlow }}/>
    <motion.path fill={colors.activeLamp} opacity=".9"
      d={boxFace(-6, -6, h + .4, 6, -6, h + .4, 6, 6, h + .4, -6, 6, h + .4)} style={{ opacity: verifiedGlow }}/>
  </motion.g>
}

function ArchHeader({ progress, colors }: { progress: MotionValue<number>, colors: Palette }) {
  const [hx, hy] = proj(0, archB0, 144)
  const scan = useTransform(progress, scanAmount)

  return <g transform={`translate(${hx.toFixed(2)} ${hy.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
    {/* Recessed dark header display */}
    <rect x="-56" y="-23" width="112" height="46" rx="10" fill={colors.headerBg}/>
    {/* Crisp { ... } JSON / API glyph */}
    <g fill="none" stroke={colors.headerText} strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-24-12C-32-12-30-3-38 0C-30 3-32 12-24 12"/>
      <path d="M24-12C32-12 30-3 38 0C30 3 32 12 24 12"/>
    </g>
    {[-12, 0, 12].map(x => <g key={x}>
      <circle cx={x} cy="0" r="3.4" fill={colors.headerText}/>
      <motion.circle cx={x} cy="0" r="3.8" fill={colors.activeLamp} style={{ opacity: scan }}/>
    </g>)}
  </g>
}

function PillarLed({ x, progress, colors }: {
  x: number, progress: MotionValue<number>, colors: Palette
}) {
  const [px, py] = proj(x, archB0, 52)
  const scan = useTransform(progress, scanAmount)

  return <g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
    <rect x="-4" y="-20" width="8" height="40" rx="4" fill={colors.ledIdle}/>
    <motion.rect x="-4" y="-20" width="8" height="40" rx="4" fill={colors.activeLamp} style={{ opacity: scan }}/>
  </g>
}

const cycleDuration = 3400

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.9 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type ApiGatewayProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function ApiGateway({ theme = 'system', paused = false, style, ...props }: ApiGatewayProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing the packet approaching on the front lane like frame 1
  const progress = useMotionValue(.18)
  const hovering = useMotionValue(0)
  const scan = useTransform(progress, scanAmount)

  const trackHalfA = 27
  const trackHalfB = 108
  const trackR = 11
  const trackPath =
    `M${pt(-trackHalfA + trackR, -trackHalfB, 0)}L${pt(trackHalfA - trackR, -trackHalfB, 0)}
     Q${pt(trackHalfA, -trackHalfB, 0)} ${pt(trackHalfA, -trackHalfB + trackR, 0)}
     L${pt(trackHalfA, trackHalfB - trackR, 0)}
     Q${pt(trackHalfA, trackHalfB, 0)} ${pt(trackHalfA - trackR, trackHalfB, 0)}
     L${pt(-trackHalfA + trackR, trackHalfB, 0)}
     Q${pt(-trackHalfA, trackHalfB, 0)} ${pt(-trackHalfA, trackHalfB - trackR, 0)}
     L${pt(-trackHalfA, -trackHalfB + trackR, 0)}
     Q${pt(-trackHalfA, -trackHalfB, 0)} ${pt(-trackHalfA + trackR, -trackHalfB, 0)}Z`

  // Exact quadratic-corner split matching the extrusion direction (+b → [1, -slope]).
  // Parameter t = 1 / (2 * (1 + slope)) gives the exact silhouette tangent point on the top-left curve.
  const tTan = 1 / (2 * (1 + slope)) // ~0.3289
  const qPt = (t: number, b: number): Point => {
    const u = 1 - t
    const a = u * u * (-archOuterA) + 2 * u * t * (-archOuterA) + t * t * (-archOuterA + outerR)
    const c = u * u * (archTopC - outerR) + 2 * u * t * archTopC + t * t * archTopC
    return [a, c]
  }
  const [tlA, tlC] = qPt(tTan, archB0)
  // Control point for the remaining upper half [tTan, 1] of the top-left quadratic curve
  const ctrlA = -archOuterA * (1 - tTan) + (-archOuterA + outerR) * tTan
  const ctrlC = archTopC
  const archTopShell =
    `M${pt(tlA, archB0, tlC)}
     L${pt(tlA, archB1, tlC)}
     Q${pt(ctrlA, archB1, ctrlC)} ${pt(-archOuterA + outerR, archB1, archTopC)}
     L${pt(archOuterA - outerR, archB1, archTopC)}
     Q${pt(archOuterA, archB1, archTopC)} ${pt(archOuterA, archB1, archTopC - outerR)}
     L${pt(archOuterA, archB1, 0)}
     L${pt(archOuterA, archB0, 0)}
     L${pt(archOuterA, archB0, archTopC - outerR)}
     Q${pt(archOuterA, archB0, archTopC)} ${pt(archOuterA - outerR, archB0, archTopC)}
     L${pt(-archOuterA + outerR, archB0, archTopC)}
     Q${pt(ctrlA, archB0, ctrlC)} ${pt(tlA, archB0, tlC)}Z`

  const archTopHighlight =
    `M${pt(-archOuterA + outerR, archB0, archTopC)}
     L${pt(-archOuterA + outerR, archB1, archTopC)}
     L${pt(archOuterA - outerR, archB1, archTopC)}
     L${pt(archOuterA - outerR, archB0, archTopC)}Z`

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric API gateway arch scanning moving request packets"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="api-gateway-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Subtle angled cast shadow from the arch across the right platform */}
      <path fill={colors.shadow} opacity=".07"
        d={boxFace(archInnerA, archB0, 0, archOuterA + 44, archB0, 0, archOuterA + 44, archB1 + 10, 0, archInnerA, archB1 + 10, 0)}/>
      {/* Recessed conveyor lane track running straight through the gateway */}
      <path d={trackPath} fill={colors.track} stroke={colors.trackOutline} strokeWidth="2" strokeLinejoin="round"/>
      {/* Interior left wall of the arch tunnel (behind passing packet) */}
      <g stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round">
        <path fill={colors.archInner} d={boxFace(-archInnerA, archB0, 0, -archInnerA, archB1, 0, -archInnerA, archB1, doorTopC - innerR, -archInnerA, archB0, doorTopC - innerR)}/>
        <path fill={colors.archInnerTop} d={boxFace(-archInnerA, archB0, doorTopC, archInnerA, archB0, doorTopC, archInnerA, archB1, doorTopC, -archInnerA, archB1, doorTopC)}/>
      </g>
      {/* Translucent green laser scan plane inside the doorway when packet crosses */}
      <motion.path fill={colors.activeLamp} opacity=".18"
        d={boxFace(-archInnerA + 2, 0, 0, archInnerA - 2, 0, 0, archInnerA - 2, 0, doorTopC - 2, -archInnerA + 2, 0, doorTopC - 2)}
        style={{ opacity: useTransform(scan, s => s * .22) }}/>
      {/* Packet exiting behind the arch doorway */}
      <PacketCube progress={progress} layer="back" colors={colors}/>
      {/* Arch outer extrusion shell (top + right thickness) */}
      <path d={archTopShell} fill={colors.archSide} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"/>
      <path d={archTopHighlight} fill={colors.archTop} stroke="none"/>
      {/* Arch front face */}
      <path d={archProfilePath(archB0)} fill={colors.archFront} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"/>
      {/* { ... } API header screen */}
      <ArchHeader progress={progress} colors={colors}/>
      {/* Vertical status LED strips on left and right pillars */}
      <PillarLed x={-60} progress={progress} colors={colors}/>
      <PillarLed x={60} progress={progress} colors={colors}/>
      {/* Packet approaching in front of the arch doorway */}
      <PacketCube progress={progress} layer="front" colors={colors}/>
    </motion.g>
  </svg>
}
