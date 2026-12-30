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
  outline: '#5b636e',
  collarTop: '#e3e7ed',
  collarLeft: '#d5dbe3',
  collarRight: '#b8c0cb',
  cylStops: ['#f6f8fa', '#ffffff', '#edf0f4', '#d8dde5'],
  topFace: '#ffffff',
  topRing: '#d0d6df',
  portFill: '#d2d7df',
  seamIdle: '#b8c0cb',
  seamActive: '#343B44',
  pillIdle: '#c2c8d2',
  cubeTop: '#56606e',
  cubeLeft: '#3e4652',
  cubeRight: '#343B44',
  cubeOutline: '#2a3038',
  ripple: '#343B44',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  collarTop: '#3e434b',
  collarLeft: '#343940',
  collarRight: '#24282e',
  cylStops: ['#424750', '#4d535d', '#383d45', '#272b31'],
  topFace: '#484e58',
  topRing: '#6c7480',
  portFill: '#2b3038',
  seamIdle: '#616975',
  seamActive: '#1a1e24',
  pillIdle: '#626a76',
  cubeTop: '#7b8594',
  cubeLeft: '#5c6573',
  cubeRight: '#424954',
  cubeOutline: '#c2c9d4',
  ripple: '#e2e6ec',
  lamp: '#00ff66',
  activeLamp: '#66ff99'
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

  // Front-half arc path for horizontal seams wrapping around the cylinder
  const seamArc = (y: number) => `M${-rx} ${y}A${rx} ${ry} 0 0 0 ${rx} ${y}`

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

  const cylGradId = `db-cyl-${uid}`
  const collarGradId = `db-collar-${uid}`
  const portClipId = `db-port-clip-${uid}`

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric animated database cylinder ingesting a data block"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={cylGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.cylStops[0]}/>
        <stop offset="28%" stopColor={colors.cylStops[1]}/>
        <stop offset="68%" stopColor={colors.cylStops[2]}/>
        <stop offset="100%" stopColor={colors.cylStops[3]}/>
      </linearGradient>
      <linearGradient id={collarGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.collarLeft}/>
        <stop offset="45%" stopColor={colors.collarTop}/>
        <stop offset="100%" stopColor={colors.collarRight}/>
      </linearGradient>
      {/* Clips the data cube cleanly at the lower lip of the central intake port */}
      <clipPath id={portClipId}>
        <path d={`M-60 -130H60V0A29 17 0 0 1 -29 0Z`}/>
      </clipPath>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="database-art" transform="translate(330 388)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Soft ground shadow beneath the circular pedestal */}
      <ellipse cx="0" cy={collarH - 6} rx={collarRx + 10} ry={collarRy + 6} fill={colors.shadow} opacity=".07"/>

      {/* Circular pedestal collar */}
      <g stroke={colors.outline} strokeWidth="2" strokeLinejoin="round">
        <path fill={`url(#${collarGradId})`}
          d={`M${-collarRx} ${-collarH}V0A${collarRx} ${collarRy} 0 0 0 ${collarRx} 0V${-collarH}A${collarRx} ${collarRy} 0 0 1 ${-collarRx} ${-collarH}Z`}/>
        <ellipse cx="0" cy={-collarH} rx={collarRx} ry={collarRy} fill={colors.collarTop}/>
      </g>

      {/* Main 3-tier stacked database cylinder body */}
      <path fill={`url(#${cylGradId})`}
        d={`M${-rx} ${yTop}V${yBottom}A${rx} ${ry} 0 0 0 ${rx} ${yBottom}V${yTop}Z`}/>

      {/* Horizontal tier seams (idle + cascading active write bands) */}
      {/* Upper rim groove (just below the top cap) */}
      <path d={seamArc(-178)} stroke={colors.seamIdle} strokeWidth="8.5" strokeLinecap="butt" fill="none"/>
      <motion.path d={seamArc(-178)} stroke={colors.seamActive} strokeWidth="8.5" strokeLinecap="butt" fill="none"
        style={{ opacity: topBandOpacity }}/>

      {/* Middle tier divider */}
      <path d={seamArc(-134)} stroke={colors.seamIdle} strokeWidth="7.5" strokeLinecap="butt" fill="none"/>
      <motion.path d={seamArc(-134)} stroke={colors.seamActive} strokeWidth="7.5" strokeLinecap="butt" fill="none"
        style={{ opacity: midBandOpacity }}/>

      {/* Lower tier divider */}
      <path d={seamArc(-74)} stroke={colors.seamIdle} strokeWidth="7.5" strokeLinecap="butt" fill="none"/>
      <motion.path d={seamArc(-74)} stroke={colors.seamActive} strokeWidth="7.5" strokeLinecap="butt" fill="none"
        style={{ opacity: botBandOpacity }}/>

      {/* Front status indicator pills on each of the 3 database tiers */}
      {[
        { y: -96, opacity: topBandOpacity },
        { y: -42, opacity: midBandOpacity },
        { y: 18, opacity: botBandOpacity }
      ].map(({ y, opacity }, i) => <g key={i}>
        <rect x="-23" y={y} width="46" height="9" rx="4.5" fill={colors.pillIdle}/>
        <motion.rect x="-23" y={y} width="46" height="9" rx="4.5" fill={colors.lamp} style={{ opacity }}/>
        <motion.rect x="-15" y={y + 2} width="30" height="5" rx="2.5" fill={colors.activeLamp} style={{ opacity }}/>
      </g>)}

      {/* Cylinder outer vertical + bottom contour */}
      <path fill="none" stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"
        d={`M${-rx} ${yTop}V${yBottom}A${rx} ${ry} 0 0 0 ${rx} ${yBottom}V${yTop}`}/>

      {/* Top circular face */}
      <ellipse cx="0" cy={yTop} rx={rx} ry={ry} fill={colors.topFace} stroke={colors.outline} strokeWidth="2.1"/>
      <ellipse cx="0" cy={yTop} rx={rx - 18} ry={ry - 10.5} fill="none" stroke={colors.topRing} strokeWidth="1.6"/>

      {/* Expanding concentric ripple ring on the top face */}
      <g transform={`translate(0 ${yTop})`}>
        <motion.g style={{ transform: rippleTransform, opacity: rippleOpacity }}>
          <ellipse cx="0" cy="0" rx={rx - 22} ry={ry - 12.8} fill="none" stroke={colors.ripple} strokeWidth="4"/>
          <ellipse cx="0" cy="0" rx={rx - 22} ry={ry - 12.8} fill="none" stroke={colors.lamp} strokeWidth="1.8" opacity=".75"/>
        </motion.g>
      </g>

      {/* Central circular intake port */}
      <g transform={`translate(0 ${yTop})`}>
        <ellipse cx="0" cy="0" rx="28" ry="16" fill={colors.portFill} stroke={colors.topRing} strokeWidth="1.4"/>
        <motion.ellipse cx="0" cy="0" rx="24" ry="13.5" fill={colors.lamp} fillOpacity=".28"
          stroke={colors.activeLamp} strokeWidth="1.6" style={{ opacity: portGlow }}/>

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
