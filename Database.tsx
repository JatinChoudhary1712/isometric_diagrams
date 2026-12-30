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

const light = {
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#686f79'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#565e69',
  collarStops: ['#cfd6e0', '#eef1f6', '#d8dee7', '#b2bbc8', '#c0c8d4'],
  collarTopStops: ['#eff2f6', '#dce2ea'],
  collarHighlight: '#ffffff',
  cylStops: ['#e8edf3', '#ffffff', '#eff2f6', '#cfd6e0', '#dce2ea'],
  topFaceStops: ['#ffffff', '#f1f4f8'],
  topRing: '#b8c1ce',
  topRingSubtle: '#d5dce5',
  topBevelLight: '#ffffff',
  portStops: ['#a9b2c0', '#cfd6e0', '#e5eaf0'],
  portRimDark: '#8b95a4',
  portRimLight: '#ffffff',
  seamStops: ['#a7b0bd', '#c7cfd9', '#b5becb', '#919baa', '#a0aab7'],
  seamShadow: '#7b8594',
  seamEdge: '#8d97a6',
  seamHighlight: '#ffffff',
  seamActive: '#2c333d',
  pillWell: '#8b95a3',
  pillBevelDark: '#7a8493',
  pillBevelLight: '#ffffff',
  pillIdle: '#b8c1ce',
  pillIdleGlint: '#eef2f7',
  cubeTop: '#56606e',
  cubeLeft: '#3e4652',
  cubeRight: '#343B44',
  cubeOutline: '#2a3038',
  ripple: '#343B44',
  lamp: '#00e65c',
  activeLamp: '#6bff95',
  lampCore: '#e6ffef'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  collarStops: ['#2e333b', '#464d58', '#333942', '#1d2127', '#272c34'],
  collarTopStops: ['#474e59', '#333942'],
  collarHighlight: '#6f7887',
  cylStops: ['#3c424b', '#58606d', '#3e444e', '#23272e', '#2f353e'],
  topFaceStops: ['#535b67', '#404650'],
  topRing: '#6f7887',
  topRingSubtle: '#58606e',
  topBevelLight: '#757e8e',
  portStops: ['#16191e', '#252a32', '#343a44'],
  portRimDark: '#101318',
  portRimLight: '#6c7584',
  seamStops: ['#4d5562', '#646d7c', '#535b68', '#3a404a', '#464d59'],
  seamShadow: '#1c2026',
  seamEdge: '#272c34',
  seamHighlight: '#7c8596',
  seamActive: '#15191f',
  pillWell: '#181c22',
  pillBevelDark: '#111419',
  pillBevelLight: '#687180',
  pillIdle: '#545c6a',
  pillIdleGlint: '#7a8494',
  cubeTop: '#7b8594',
  cubeLeft: '#5c6573',
  cubeRight: '#424954',
  cubeOutline: '#c2c9d4',
  ripple: '#e2e6ec',
  lamp: '#00ff66',
  activeLamp: '#78ffab',
  lampCore: '#eafff2'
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.7 }: {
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
const easeOut = (t: number) => 1 - (1 - t) ** 3

function bell(p: number, start: number, peak: number, end: number) {
  if (p <= start || p >= end) return 0
  if (p < peak) return easeInOut((p - start) / (peak - start))
  return 1 - easeInOut((p - peak) / (end - peak))
}

const cycleDuration = 4600

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type DatabaseProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function Database({ theme = 'system', paused = false, style, ...props }: DatabaseProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start at frame showing the dark data cube arriving at the top port with expanding ring
  const progress = useMotionValue(.22)
  const hovering = useMotionValue(0)

  // Cylinder geometry
  const rx = 112
  const ry = 65
  const yBottom = -14
  const yTop = -202
  const collarRx = 142
  const collarRy = 82
  const collarH = 18

  const cylBodyPath = `M${-rx} ${yTop}V${yBottom}A${rx} ${ry} 0 0 0 ${rx} ${yBottom}V${yTop}Z`

  // Front-half arc path for horizontal seams wrapping around the cylinder
  const seamArc = (y: number) => `M${-rx} ${y}A${rx} ${ry} 0 0 0 ${rx} ${y}`

  // Gently curved pill arc hugging the front curvature of the cylinder
  const pillArc = (cy: number, hw = 19.5) => `M${-hw} ${(cy - 0.9).toFixed(2)}Q0 ${(cy + 1.7).toFixed(2)} ${hw} ${(cy - 0.9).toFixed(2)}`

  // Cube vertical descent into the central intake port
  const cubeTransform = useTransform(progress, p => {
    if (p < .24) {
      const t = easeInOut(p / .24)
      const y = -68 * (1 - t) - 2
      return `matrix(1, 0, 0, 1, 0, ${y.toFixed(2)})`
    }
    if (p < .46) {
      const t = easeInOut((p - .24) / .22)
      const y = -2 + 34 * t
      return `matrix(1, 0, 0, 1, 0, ${y.toFixed(2)})`
    }
    return 'matrix(1, 0, 0, 1, 0, 32)'
  })

  const cubeOpacity = useTransform(progress, p => {
    if (p < .07) return easeOut(p / .07)
    if (p < .26) return 1
    if (p < .46) return Math.max(0, 1 - easeInOut((p - .26) / .20))
    return 0
  })

  // Concentric ripple ring expanding outward on the top face during cube ingestion
  const rippleTransform = useTransform(progress, p => {
    if (p < .20 || p > .60) return 'matrix(0.32, 0, 0, 0.32, 0, 0)'
    const t = easeOut((p - .20) / .40)
    const s = 0.32 + 0.68 * t
    return `matrix(${s.toFixed(3)}, 0, 0, ${s.toFixed(3)}, 0, 0)`
  })
  const rippleOpacity = useTransform(progress, p => bell(p, .18, .32, .58))

  // Sequential write cascade through the 3 database seams & front status pills
  const topBandOpacity = useTransform(progress, p => bell(p, .38, .50, .64))
  const midBandOpacity = useTransform(progress, p => bell(p, .50, .62, .76))
  const botBandOpacity = useTransform(progress, p => bell(p, .62, .74, .88))

  const portGlow = useTransform(progress, p => bell(p, .22, .34, .50))

  const isDark = colors === dark
  const cylGradId = `db-cyl-${uid}`
  const collarGradId = `db-collar-${uid}`
  const collarTopGradId = `db-collar-top-${uid}`
  const topFaceGradId = `db-top-face-${uid}`
  const portGradId = `db-port-${uid}`
  const seamGradId = `db-seam-${uid}`
  const cylClipId = `db-cyl-clip-${uid}`
  const portClipId = `db-port-clip-${uid}`
  const glowFilterId = `db-glow-${uid}`

  const seams = [
    { y: -178, width: 8.5, opacity: topBandOpacity },
    { y: -134, width: 7.5, opacity: midBandOpacity },
    { y: -74, width: 7.5, opacity: botBandOpacity }
  ]

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric animated database cylinder ingesting a data block"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={cylGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.cylStops[0]}/>
        <stop offset="22%" stopColor={colors.cylStops[1]}/>
        <stop offset="52%" stopColor={colors.cylStops[2]}/>
        <stop offset="84%" stopColor={colors.cylStops[3]}/>
        <stop offset="100%" stopColor={colors.cylStops[4]}/>
      </linearGradient>
      <linearGradient id={collarGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.collarStops[0]}/>
        <stop offset="24%" stopColor={colors.collarStops[1]}/>
        <stop offset="54%" stopColor={colors.collarStops[2]}/>
        <stop offset="85%" stopColor={colors.collarStops[3]}/>
        <stop offset="100%" stopColor={colors.collarStops[4]}/>
      </linearGradient>
      <linearGradient id={collarTopGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.collarTopStops[0]}/>
        <stop offset="100%" stopColor={colors.collarTopStops[1]}/>
      </linearGradient>
      <linearGradient id={topFaceGradId} x1="18%" y1="0%" x2="82%" y2="100%">
        <stop offset="0%" stopColor={colors.topFaceStops[0]}/>
        <stop offset="100%" stopColor={colors.topFaceStops[1]}/>
      </linearGradient>
      <linearGradient id={portGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.portStops[0]}/>
        <stop offset="58%" stopColor={colors.portStops[1]}/>
        <stop offset="100%" stopColor={colors.portStops[2]}/>
      </linearGradient>
      <linearGradient id={seamGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.seamStops[0]}/>
        <stop offset="24%" stopColor={colors.seamStops[1]}/>
        <stop offset="54%" stopColor={colors.seamStops[2]}/>
        <stop offset="84%" stopColor={colors.seamStops[3]}/>
        <stop offset="100%" stopColor={colors.seamStops[4]}/>
      </linearGradient>
      {/* Soft neon bloom for active status indicator pills */}
      <filter id={glowFilterId} x="-50%" y="-120%" width="200%" height="340%">
        <feGaussianBlur stdDeviation="4.5"/>
      </filter>
      {/* Clips all horizontal tier seams & bevel highlights cleanly inside the cylinder silhouette */}
      <clipPath id={cylClipId}>
        <path d={cylBodyPath}/>
      </clipPath>
      {/* Clips the data cube cleanly at the lower lip of the central intake port */}
      <clipPath id={portClipId}>
        <path d="M-60 -130H60V0H28A28 16.2 0 0 1 -28 0H-60Z"/>
      </clipPath>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="database-art" transform="translate(330 388)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Multi-layered soft ground & contact shadow beneath the circular pedestal */}
      <ellipse cx="0" cy={collarH - 4} rx={collarRx + 14} ry={collarRy + 8} fill={colors.shadow} opacity={isDark ? '.22' : '.06'}/>
      <ellipse cx="0" cy={collarH - 12} rx={collarRx + 4} ry={collarRy + 2} fill={colors.shadow} opacity={isDark ? '.28' : '.09'}/>

      {/* Circular pedestal collar */}
      <g stroke={colors.outline} strokeWidth="2" strokeLinejoin="round">
        <path fill={`url(#${collarGradId})`}
          d={`M${-collarRx} ${-collarH}V0A${collarRx} ${collarRy} 0 0 0 ${collarRx} 0V${-collarH}A${collarRx} ${collarRy} 0 0 1 ${-collarRx} ${-collarH}Z`}/>
        <ellipse cx="0" cy={-collarH} rx={collarRx} ry={collarRy} fill={`url(#${collarTopGradId})`}/>
      </g>
      {/* Collar inner bevel ring & crisp front rim highlight */}
      <ellipse cx="0" cy={-collarH} rx={collarRx - 7} ry={collarRy - 4} fill="none"
        stroke={colors.topRingSubtle} strokeWidth="1.2" opacity=".8"/>
      <path d={`M${-collarRx + 1.5} ${-collarH}A${collarRx - 1.5} ${collarRy - 0.9} 0 0 0 ${collarRx - 1.5} ${-collarH}`}
        fill="none" stroke={colors.collarHighlight} strokeWidth="1.35" opacity={isDark ? '.45' : '.85'}/>

      {/* Ambient occlusion contact shadow where the cylinder seats onto the collar */}
      <ellipse cx="0" cy={yBottom + 4} rx={rx + 6} ry={ry + 3.5} fill={colors.shadow} opacity={isDark ? '.36' : '.12'}/>

      {/* Main 3-tier stacked database cylinder body */}
      <path fill={`url(#${cylGradId})`} d={cylBodyPath}/>

      {/* Horizontal tier seams clipped flush to the cylinder vertical edges */}
      <g clipPath={`url(#${cylClipId})`}>
        {seams.map(({ y, width, opacity }, i) => {
          const half = width / 2
          return <g key={i}>
            {/* Upper bevel edge */}
            <path d={seamArc(y - half - 0.6)} stroke={colors.seamEdge} strokeWidth="1.15"
              strokeLinecap="butt" fill="none" opacity=".7"/>
            {/* Recessed cylindrical groove channel */}
            <path d={seamArc(y)} stroke={`url(#${seamGradId})`} strokeWidth={width}
              strokeLinecap="butt" fill="none"/>
            {/* Inner upper overhang shadow */}
            <path d={seamArc(y - half + 1.1)} stroke={colors.seamShadow} strokeWidth="1.5"
              strokeLinecap="butt" fill="none" opacity={isDark ? '.75' : '.42'}/>
            {/* Crisp lower bevel highlight catching overhead light */}
            <path d={seamArc(y + half + 1)} stroke={colors.seamHighlight} strokeWidth="1.6"
              strokeLinecap="butt" fill="none" opacity={isDark ? '.52' : '.92'}/>
            {/* Cascading active write band */}
            <motion.g style={{ opacity }}>
              <path d={seamArc(y)} stroke={colors.seamActive} strokeWidth={width}
                strokeLinecap="butt" fill="none"/>
              <path d={seamArc(y + 0.4)} stroke={colors.lamp} strokeWidth="1.5"
                strokeLinecap="butt" fill="none" opacity={isDark ? '.68' : '.42'}/>
            </motion.g>
          </g>
        })}
      </g>

      {/* Curved, recessed front status indicator pills on each of the 3 database tiers */}
      {[
        { cy: -91.5, opacity: topBandOpacity },
        { cy: -37.5, opacity: midBandOpacity },
        { cy: 22.5, opacity: botBandOpacity }
      ].map(({ cy, opacity }, i) => <g key={i} fill="none" strokeLinecap="round">
        {/* Lower bevel catchlight & upper recessed shadow lip */}
        <path d={pillArc(cy + 1.1, 20)} stroke={colors.pillBevelLight} strokeWidth="10.2" opacity={isDark ? '.45' : '.9'}/>
        <path d={pillArc(cy - 0.8, 20)} stroke={colors.pillBevelDark} strokeWidth="10.2" opacity={isDark ? '.85' : '.55'}/>
        {/* Recessed pill housing well */}
        <path d={pillArc(cy, 19.5)} stroke={colors.pillWell} strokeWidth="9.4"/>
        {/* Idle lens & subtle top specular */}
        <path d={pillArc(cy, 18.8)} stroke={colors.pillIdle} strokeWidth="7.4"/>
        <path d={pillArc(cy - 1.5, 13.5)} stroke={colors.pillIdleGlint} strokeWidth="1.3" opacity=".65"/>
        {/* Brighter neon green active glow */}
        <motion.g style={{ opacity }}>
          <path d={pillArc(cy, 19)} stroke={colors.lamp} strokeWidth="10.5"
            opacity={isDark ? '.78' : '.62'} filter={`url(#${glowFilterId})`}/>
          <path d={pillArc(cy, 18.8)} stroke={colors.lamp} strokeWidth="7.6"/>
          <path d={pillArc(cy, 15.5)} stroke={colors.activeLamp} strokeWidth="4.2"/>
          <path d={pillArc(cy - 1.1, 10.5)} stroke={colors.lampCore} strokeWidth="1.5" opacity=".9"/>
        </motion.g>
      </g>)}

      {/* Cylinder outer vertical + bottom contour */}
      <path fill="none" stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"
        d={`M${-rx} ${yTop}V${yBottom}A${rx} ${ry} 0 0 0 ${rx} ${yBottom}V${yTop}`}/>

      {/* Top circular face with subtle gradient & machined chamfer */}
      <ellipse cx="0" cy={yTop} rx={rx} ry={ry} fill={`url(#${topFaceGradId})`} stroke={colors.outline} strokeWidth="2.1"/>
      <ellipse cx="0" cy={yTop} rx={rx - 2.3} ry={ry - 1.4} fill="none"
        stroke={colors.topBevelLight} strokeWidth="1.3" opacity={isDark ? '.5' : '.95'}/>

      {/* Sharpened concentric rings on top face */}
      <ellipse cx="0" cy={yTop} rx={rx - 15.5} ry={ry - 9} fill="none"
        stroke={colors.topBevelLight} strokeWidth="1.2" opacity={isDark ? '.45' : '.9'}/>
      <ellipse cx="0" cy={yTop} rx={rx - 17.5} ry={ry - 10.2} fill="none"
        stroke={colors.topRing} strokeWidth="1.6"/>
      <ellipse cx="0" cy={yTop} rx={rx - 37} ry={ry - 21.5} fill="none"
        stroke={colors.topRingSubtle} strokeWidth="1.15"/>

      {/* Expanding concentric ripple ring on the top face */}
      <g transform={`translate(0 ${yTop})`}>
        <motion.g style={{ transform: rippleTransform, opacity: rippleOpacity }}>
          <ellipse cx="0" cy="0" rx={rx - 22} ry={ry - 12.8} fill="none" stroke={colors.ripple} strokeWidth="3.6"/>
          <ellipse cx="0" cy="0" rx={rx - 22} ry={ry - 12.8} fill="none" stroke={colors.lamp} strokeWidth="1.8" opacity=".82"/>
        </motion.g>
      </g>

      {/* Central circular intake port with recessed bevel */}
      <g transform={`translate(0 ${yTop})`}>
        {/* Outer port chamfer ring */}
        <ellipse cx="0" cy="0" rx="34" ry="19.8" fill="none" stroke={colors.topRingSubtle} strokeWidth="1.2"/>
        <path d="M-34 0A34 19.8 0 0 0 34 0" fill="none" stroke={colors.portRimLight} strokeWidth="1.1" opacity={isDark ? '.45' : '.85'}/>

        {/* Recessed port well */}
        <ellipse cx="0" cy="0" rx="28" ry="16.2" fill={`url(#${portGradId})`} stroke={colors.portRimDark} strokeWidth="1.5"/>
        {/* Inner back-wall shadow & front-rim bevel highlight */}
        <path d="M-26.6 -0.2A26.6 15.2 0 0 1 26.6 -0.2" fill="none"
          stroke={colors.portRimDark} strokeWidth="1.7" opacity={isDark ? '.85' : '.5'}/>
        <path d="M-28.4 0.5A28.4 16.5 0 0 0 28.4 0.5" fill="none"
          stroke={colors.portRimLight} strokeWidth="1.5" opacity={isDark ? '.55' : '.92'}/>

        {/* Active intake port neon glow */}
        <motion.g style={{ opacity: portGlow }}>
          <ellipse cx="0" cy="0" rx="24.5" ry="14" fill={colors.lamp} fillOpacity=".28"
            stroke={colors.activeLamp} strokeWidth="1.8"/>
          <ellipse cx="0" cy="0" rx="19" ry="10.8" fill="none"
            stroke={colors.lampCore} strokeWidth="1.1" opacity=".75"/>
        </motion.g>

        {/* 3D rounded data cube dropping into the intake port */}
        <g clipPath={`url(#${portClipId})`}>
          <motion.g style={{ transform: cubeTransform, opacity: cubeOpacity }}>
            <RoundedBox aC={0} bC={0} ha={17} hb={17} c0={-4} c1={24} r={5}
              top={colors.cubeTop} left={colors.cubeLeft} right={colors.cubeRight}
              outline={colors.cubeOutline} strokeWidth={1.65}/>
          </motion.g>
        </g>
      </g>
    </motion.g>
  </svg>
}
