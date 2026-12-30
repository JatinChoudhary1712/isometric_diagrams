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
  track: '#d6dbe2',
  trackLo: '#e3e7ed',
  trackOutline: '#b8c0ca',
  archFront: '#f8f9fb',
  archFrontLo: '#e7ebf0',
  archTop: '#ffffff',
  archSide: '#dde1e6',
  archSideLo: '#c7ced8',
  archInner: '#d2d7df',
  archInnerLo: '#bac1cc',
  archInnerTop: '#c4cad3',
  headerBg: '#414954',
  headerBgLo: '#2d333c',
  headerGloss: '#ffffff',
  rimHighlight: '#ffffff',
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
  trackLo: '#2f343a',
  trackOutline: '#565d67',
  archFront: '#3d4046',
  archFrontLo: '#2d3036',
  archTop: '#484c54',
  archSide: '#2a2d33',
  archSideLo: '#1d2025',
  archInner: '#24282e',
  archInnerLo: '#181b20',
  archInnerTop: '#1a1d21',
  headerBg: '#232830',
  headerBgLo: '#15191f',
  headerGloss: '#cfd6e0',
  rimHighlight: '#6b727d',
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

function PacketCube({ progress, layer, colors, glowFilterId }: {
  progress: MotionValue<number>, layer: 'front' | 'back', colors: Palette, glowFilterId: string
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
  const verifiedHalo = useTransform(verifiedGlow, v => v * .5)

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
    {/* Bright green verified top strip with subtle glow halo once packet passes through the gateway */}
    <motion.path stroke={colors.activeLamp} strokeWidth="5.5" strokeLinecap="round" filter={`url(#${glowFilterId})`}
      d={`M${pt(-9, -s, h * .46)}L${pt(9, -s, h * .46)}`} style={{ opacity: verifiedHalo }}/>
    <motion.path stroke={colors.activeLamp} strokeWidth="4" strokeLinecap="round"
      d={`M${pt(-9, -s, h * .46)}L${pt(9, -s, h * .46)}`} style={{ opacity: verifiedGlow }}/>
    <motion.path fill={colors.activeLamp} opacity=".9"
      d={boxFace(-6, -6, h + .4, 6, -6, h + .4, 6, 6, h + .4, -6, 6, h + .4)} style={{ opacity: verifiedGlow }}/>
  </motion.g>
}

function ArchHeader({ progress, colors, headerBgGradId, headerGlossGradId, headerClipId, glowFilterId }: {
  progress: MotionValue<number>, colors: Palette,
  headerBgGradId: string, headerGlossGradId: string, headerClipId: string, glowFilterId: string
}) {
  const [hx, hy] = proj(0, archB0, 144)
  const scan = useTransform(progress, scanAmount)
  const scanHalo = useTransform(scan, v => v * .55)

  return <g transform={`translate(${hx.toFixed(2)} ${hy.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
    {/* Recessed dark header display with subtle gradient & inner rim */}
    <rect x="-56" y="-23" width="112" height="46" rx="10" fill={`url(#${headerBgGradId})`} stroke={colors.outline} strokeWidth="1.2" strokeOpacity=".5"/>
    <g clipPath={`url(#${headerClipId})`}>
      {/* Crisp { ... } JSON / API glyph */}
      <g fill="none" stroke={colors.headerText} strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-24-12C-32-12-30-3-38 0C-30 3-32 12-24 12"/>
        <path d="M24-12C32-12 30-3 38 0C30 3 32 12 24 12"/>
      </g>
      {[-12, 0, 12].map(x => <g key={x}>
        <circle cx={x} cy="0" r="3.4" fill={colors.headerText}/>
        <motion.circle cx={x} cy="0" r="6.8" fill={colors.activeLamp} filter={`url(#${glowFilterId})`}
          style={{ opacity: scanHalo }}/>
        <motion.circle cx={x} cy="0" r="3.8" fill={colors.activeLamp} style={{ opacity: scan }}/>
      </g>)}
      {/* Diagonal glass specular reflection */}
      <path d="M-58-24H12L-24 24H-58Z" fill={`url(#${headerGlossGradId})`}/>
    </g>
  </g>
}

function PillarLed({ x, progress, colors, glowFilterId }: {
  x: number, progress: MotionValue<number>, colors: Palette, glowFilterId: string
}) {
  const [px, py] = proj(x, archB0, 52)
  const scan = useTransform(progress, scanAmount)
  const scanHalo = useTransform(scan, v => v * .5)

  return <g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
    <rect x="-4" y="-20" width="8" height="40" rx="4" fill={colors.ledIdle}/>
    <motion.rect x="-6.5" y="-22.5" width="13" height="45" rx="6.5" fill={colors.activeLamp} filter={`url(#${glowFilterId})`}
      style={{ opacity: scanHalo }}/>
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
  const uid = useId().replace(/:/g, '')
  const archFrontGradId = `ag-arch-front-${uid}`
  const archSideGradId = `ag-arch-side-${uid}`
  const archInnerGradId = `ag-arch-inner-${uid}`
  const trackGradId = `ag-track-${uid}`
  const headerBgGradId = `ag-header-bg-${uid}`
  const headerGlossGradId = `ag-header-gloss-${uid}`
  const headerClipId = `ag-header-clip-${uid}`
  const glowFilterId = `ag-glow-${uid}`

  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing the packet approaching on the front lane like frame 1
  const progress = useMotionValue(.18)
  const hovering = useMotionValue(0)
  const scan = useTransform(progress, scanAmount)
  const scanPlaneOpacity = useTransform(scan, s => s * .22)
  const scanBeamOpacity = useTransform(scan, s => s * .65)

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
    <defs>
      <linearGradient id={archFrontGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.archFront}/>
        <stop offset="100%" stopColor={colors.archFrontLo}/>
      </linearGradient>
      <linearGradient id={archSideGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.archSide}/>
        <stop offset="100%" stopColor={colors.archSideLo}/>
      </linearGradient>
      <linearGradient id={archInnerGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.archInnerLo}/>
        <stop offset="100%" stopColor={colors.archInner}/>
      </linearGradient>
      <linearGradient id={trackGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.trackLo}/>
        <stop offset="50%" stopColor={colors.track}/>
        <stop offset="100%" stopColor={colors.trackLo}/>
      </linearGradient>
      <linearGradient id={headerBgGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.headerBg}/>
        <stop offset="100%" stopColor={colors.headerBgLo}/>
      </linearGradient>
      <linearGradient id={headerGlossGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.headerGloss} stopOpacity=".22"/>
        <stop offset="55%" stopColor={colors.headerGloss} stopOpacity=".04"/>
        <stop offset="100%" stopColor={colors.headerGloss} stopOpacity="0"/>
      </linearGradient>
      <clipPath id={headerClipId}>
        <rect x="-56" y="-23" width="112" height="46" rx="10"/>
      </clipPath>
      <filter id={glowFilterId} x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="3" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="api-gateway-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Grounded contact shadows under both arch pillars + angled cast shadow */}
      <path fill={colors.shadow} opacity=".09"
        d={boxFace(-archOuterA - 5, archB0 - 5, 0, -archInnerA + 3, archB0 - 5, 0, -archInnerA + 3, archB1 + 6, 0, -archOuterA - 5, archB1 + 6, 0)}/>
      <path fill={colors.shadow} opacity=".07"
        d={boxFace(archInnerA - 2, archB0 - 5, 0, archOuterA + 44, archB0 - 5, 0, archOuterA + 44, archB1 + 10, 0, archInnerA - 2, archB1 + 10, 0)}/>
      {/* Recessed conveyor lane track running straight through the gateway */}
      <path d={trackPath} fill={`url(#${trackGradId})`} stroke={colors.trackOutline} strokeWidth="2" strokeLinejoin="round"/>
      <path stroke={colors.trackOutline} strokeWidth="1.2" strokeDasharray="6 7" opacity=".55"
        d={`M${pt(0, -trackHalfB + 10, 0)}L${pt(0, trackHalfB - 10, 0)}`}/>
      {/* Interior left wall of the arch tunnel (behind passing packet) */}
      <g stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round">
        <path fill={`url(#${archInnerGradId})`} d={boxFace(-archInnerA, archB0, 0, -archInnerA, archB1, 0, -archInnerA, archB1, doorTopC - innerR, -archInnerA, archB0, doorTopC - innerR)}/>
        <path fill={colors.archInnerTop} d={boxFace(-archInnerA, archB0, doorTopC, archInnerA, archB0, doorTopC, archInnerA, archB1, doorTopC, -archInnerA, archB1, doorTopC)}/>
      </g>
      {/* Translucent green laser scan plane inside the doorway when packet crosses */}
      <motion.path fill={colors.activeLamp}
        d={boxFace(-archInnerA + 2, 0, 0, archInnerA - 2, 0, 0, archInnerA - 2, 0, doorTopC - 2, -archInnerA + 2, 0, doorTopC - 2)}
        style={{ opacity: scanPlaneOpacity }}/>
      <motion.path stroke={colors.activeLamp} strokeWidth="2.2" filter={`url(#${glowFilterId})`}
        d={`M${pt(-archInnerA + 3, 0, 2)}L${pt(archInnerA - 3, 0, 2)}`}
        style={{ opacity: scanBeamOpacity }}/>
      {/* Packet exiting behind the arch doorway */}
      <PacketCube progress={progress} layer="back" colors={colors} glowFilterId={glowFilterId}/>
      {/* Arch outer extrusion shell (top + right thickness) */}
      <path d={archTopShell} fill={`url(#${archSideGradId})`} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"/>
      <path d={archTopHighlight} fill={colors.archTop} stroke="none"/>
      {/* Arch front face with directional shading */}
      <path d={archProfilePath(archB0)} fill={`url(#${archFrontGradId})`} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"/>
      {/* Subtle front-face top-rim highlight */}
      <path fill="none" stroke={colors.rimHighlight} strokeWidth="1.2" strokeLinecap="round" opacity=".55"
        d={`M${pt(-archOuterA + outerR, archB0, archTopC - 2.5)}L${pt(archOuterA - outerR, archB0, archTopC - 2.5)}`}/>
      {/* { ... } API header screen */}
      <ArchHeader progress={progress} colors={colors}
        headerBgGradId={headerBgGradId} headerGlossGradId={headerGlossGradId}
        headerClipId={headerClipId} glowFilterId={glowFilterId}/>
      {/* Vertical status LED strips on left and right pillars */}
      <PillarLed x={-60} progress={progress} colors={colors} glowFilterId={glowFilterId}/>
      <PillarLed x={60} progress={progress} colors={colors} glowFilterId={glowFilterId}/>
      {/* Packet approaching in front of the arch doorway */}
      <PacketCube progress={progress} layer="front" colors={colors} glowFilterId={glowFilterId}/>
    </motion.g>
  </svg>
}
