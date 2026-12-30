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
  outline: '#565d67',
  bodyTopLight: '#ffffff',
  bodyTopShade: '#edf1f6',
  bodyLeftLight: '#f8fafc',
  bodyLeftShade: '#e8edf3',
  bodyRightLight: '#e3e7ee',
  bodyRightShade: '#cdd4df',
  bevelHi: '#ffffff',
  shackleStops: ['#f2f4f8', '#dbe0e8', '#bcc5d2', '#9ea8b6'],
  shackleShadow: '#8c96a4',
  shackleHighlight: '#ffffff',
  socketRim: '#c5ccd6',
  socketInterior: '#343B44',
  badgeLight: '#434c58',
  badgeDark: '#2c323a',
  badgeRim: '#4a5360',
  keyholeFill: '#ffffff',
  pillFill: '#ffffff',
  pillInner: '#e7ebf0',
  pillStroke: '#aeb6c2',
  dotFill: '#343B44',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#14171c',
  outline: '#a8a8a8',
  bodyTopLight: '#525965',
  bodyTopShade: '#414752',
  bodyLeftLight: '#414752',
  bodyLeftShade: '#323740',
  bodyRightLight: '#31363f',
  bodyRightShade: '#23272e',
  bevelHi: '#6b7380',
  shackleStops: ['#8a93a0', '#6d7582', '#525a66', '#3d434d'],
  shackleShadow: '#343B44',
  shackleHighlight: '#c2cad6',
  socketRim: '#5c6470',
  socketInterior: '#1c2026',
  badgeLight: '#323842',
  badgeDark: '#1e2228',
  badgeRim: '#626b78',
  keyholeFill: '#f0f3f7',
  pillFill: '#262b33',
  pillInner: '#1c2026',
  pillStroke: '#646d7a',
  dotFill: '#e6ebf2',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 2 }: {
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

// Compute the exact isometric silhouette, highlight ridge, and shadow ridge of a 3D cylindrical U-shackle
function buildShacklePaths(R: number, rTube: number, cArchBase: number, cLegLeft: number, cLegRight: number) {
  type Sample = { a: number, c: number, ta: number, tc: number }
  const samples: Sample[] = [
    { a: -R, c: cLegLeft, ta: 0, tc: 1 }
  ]

  const steps = 44
  for (let i = 0; i <= steps; i++) {
    const theta = Math.PI * (1 - i / steps)
    samples.push({
      a: R * Math.cos(theta),
      c: cArchBase + R * Math.sin(theta),
      ta: Math.sin(theta),
      tc: -Math.cos(theta)
    })
  }

  samples.push({ a: R, c: cLegRight, ta: 0, tc: -1 })

  const outer: Point[] = []
  const inner: Point[] = []
  const highlight: Point[] = []
  const shadow: Point[] = []

  for (const { a, c, ta, tc } of samples) {
    const [cx, cy] = proj(a, 0, c)
    const vTx = ta
    const vTy = ta * slope - tc
    const len = Math.hypot(vTx, vTy)
    const nx = vTy / len
    const ny = -vTx / len

    const v1x = -tc
    const v1y = -tc * slope - ta
    const v2x = 1
    const v2y = -slope
    const w = rTube * Math.hypot(v1x * nx + v1y * ny, v2x * nx + v2y * ny)

    outer.push([cx + nx * w, cy + ny * w])
    inner.push([cx - nx * w, cy - ny * w])

    // Top-left specular ridge & back-right cylindrical shadow band
    highlight.push([cx + nx * w * 0.34 - 3.2, cy + ny * w * 0.34 - 2.4])
    shadow.push([cx - nx * w * 0.42 + 3.6, cy - ny * w * 0.42 + 2.6])
  }

  const rxTube = rTube * Math.SQRT2
  const ryTube = rxTube * slope
  const fmt = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`

  const silhouette =
    `M${fmt(outer[0])}` +
    outer.slice(1).map(p => `L${fmt(p)}`).join('') +
    `A${rxTube.toFixed(2)} ${ryTube.toFixed(2)} 0 0 1 ${fmt(inner[inner.length - 1])}` +
    inner.slice(0, -1).reverse().map(p => `L${fmt(p)}`).join('') +
    `A${rxTube.toFixed(2)} ${ryTube.toFixed(2)} 0 0 1 ${fmt(outer[0])}Z`

  const highlightPath = `M${fmt(highlight[0])}` + highlight.slice(1).map(p => `L${fmt(p)}`).join('')
  const shadowPath = `M${fmt(shadow[0])}` + shadow.slice(1).map(p => `L${fmt(p)}`).join('')

  return { silhouette, highlightPath, shadowPath, rxTube, ryTube }
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)
const easeOut = (t: number) => 1 - (1 - t) ** 3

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

// 5 PIN dot horizontal offsets inside the isometric pill on the front-left face
const DOT_XS = [-42, -21, 0, 21, 42] as const

function PinDot({ cx, cy, index, progress, colors }: {
  cx: number, cy: number, index: number, progress: MotionValue<number>, colors: Palette
}) {
  const enterStart = 0.06 + index * 0.09
  const enterEnd = enterStart + 0.065
  const clearStart = 0.85
  const clearEnd = 0.93

  const opacity = useTransform(progress, p => {
    if (p < enterStart || p >= clearEnd) return 0
    if (p < enterEnd) return easeOut((p - enterStart) / (enterEnd - enterStart))
    if (p < clearStart) return 1
    return 1 - easeInOut((p - clearStart) / (clearEnd - clearStart))
  })

  const scale = useTransform(progress, p => {
    if (p < enterStart || p >= clearEnd) return 0.25
    if (p < enterEnd) return 0.25 + 0.75 * easeOut((p - enterStart) / (enterEnd - enterStart))
    if (p < clearStart) return 1
    return 1 - 0.55 * easeInOut((p - clearStart) / (clearEnd - clearStart))
  })

  return <g transform={`translate(${cx} ${cy})`}>
    <motion.circle cx="0" cy="0" r="6" fill={colors.dotFill} style={{ opacity, scale }}/>
  </g>
}

export type SecretsManagerProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

// Static geometry constants
const BODY_HA = 94
const BODY_HB = 46
const BODY_C0 = 0
const BODY_C1 = 166
const BODY_R = 18

const SHACKLE_R = 52
const SHACKLE_TUBE_R = 12.5
const SHACKLE_ARCH_BASE = BODY_C1 + 50
const SHACKLE_LEG_LEFT = BODY_C1 - 36
const SHACKLE_LEG_RIGHT = BODY_C1 - 16
const SOCKET_R = 16.5

const SHACKLE = buildShacklePaths(
  SHACKLE_R,
  SHACKLE_TUBE_R,
  SHACKLE_ARCH_BASE,
  SHACKLE_LEG_LEFT,
  SHACKLE_LEG_RIGHT
)

export default function SecretsManager({ theme = 'system', paused = false, style, ...props }: SecretsManagerProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start in the unlocked frame showing all 5 dots, neon green glow, and lifted shackle
  const progress = useMotionValue(0.66)
  const hovering = useMotionValue(0)

  // Neon green glow on keyhole rim & PIN pill once all 5 dots are entered
  const unlockGlow = useTransform(progress, p => {
    if (p < 0.50 || p >= 0.85) return 0
    if (p < 0.57) return easeInOut((p - 0.50) / 0.07)
    if (p < 0.77) return 1
    return 1 - easeInOut((p - 0.77) / 0.08)
  })
  const badgeHaloOpacity = useTransform(unlockGlow, g => g * 0.28)
  const pillHaloOpacity = useTransform(unlockGlow, g => g * 0.26)
  const pillTintOpacity = useTransform(unlockGlow, g => g * 0.14)

  // Smooth upward unlock lift of the 3D U-shaped shackle
  const shackleTransform = useTransform(progress, p => {
    let lift = 0
    if (p >= 0.53 && p < 0.63) {
      lift = easeInOut((p - 0.53) / 0.10) * 28
    } else if (p >= 0.63 && p < 0.75) {
      lift = 28
    } else if (p >= 0.75 && p < 0.85) {
      lift = (1 - easeInOut((p - 0.75) / 0.10)) * 28
    }
    return `matrix(1, 0, 0, 1, 0, ${(-lift).toFixed(2)})`
  })

  // Soft ground shadow loop around padlock base
  const shadowLoop = (() => {
    const a0 = -BODY_HA - 6
    const a1 = BODY_HA + 6
    const b0 = -BODY_HB - 6
    const b1 = BODY_HB + 6
    const r = BODY_R + 4
    return `M${pt(a0 + r, b0, -2)}L${pt(a1 - r, b0, -2)}Q${pt(a1, b0, -2)} ${pt(a1, b0 + r, -2)}
      L${pt(a1, b1 - r, -2)}Q${pt(a1, b1, -2)} ${pt(a1 - r, b1, -2)}
      L${pt(a0 + r, b1, -2)}Q${pt(a0, b1, -2)} ${pt(a0, b1 - r, -2)}
      L${pt(a0, b0 + r, -2)}Q${pt(a0, b0, -2)} ${pt(a0 + r, b0, -2)}Z`
  })()

  // Crisp inset top-rim bevel highlight loop on padlock top face
  const topRimLoop = (() => {
    const a0 = -BODY_HA + 5
    const a1 = BODY_HA - 5
    const b0 = -BODY_HB + 5
    const b1 = BODY_HB - 5
    const r = BODY_R - 4
    return `M${pt(a0 + r, b0, BODY_C1)}L${pt(a1 - r, b0, BODY_C1)}Q${pt(a1, b0, BODY_C1)} ${pt(a1, b0 + r, BODY_C1)}
      L${pt(a1, b1 - r, BODY_C1)}Q${pt(a1, b1, BODY_C1)} ${pt(a1 - r, b1, BODY_C1)}
      L${pt(a0 + r, b1, BODY_C1)}Q${pt(a0, b1, BODY_C1)} ${pt(a0, b1 - r, BODY_C1)}
      L${pt(a0, b0 + r, BODY_C1)}Q${pt(a0, b0, BODY_C1)} ${pt(a0 + r, b0, BODY_C1)}Z`
  })()

  // Socket hole centers on the top face (c = BODY_C1)
  const [leftSockX, leftSockY] = proj(-SHACKLE_R, 0, BODY_C1)
  const [rightSockX, rightSockY] = proj(SHACKLE_R, 0, BODY_C1)
  const sockRx = SOCKET_R * Math.SQRT2
  const sockRy = sockRx * slope

  // Front-left face origin for isometric shear matrix(1, slope, 0, 1, faceX, faceY)
  const [faceX, faceY] = proj(0, -BODY_HB, BODY_C1 / 2)

  // Clip path so shackle legs emerge cleanly out of the two recessed socket holes
  const socketClipPath =
    `M-220 -420H220V${rightSockY.toFixed(2)}` +
    `L${(rightSockX + sockRx).toFixed(2)} ${rightSockY.toFixed(2)}` +
    `A${sockRx.toFixed(2)} ${sockRy.toFixed(2)} 0 0 1 ${(rightSockX - sockRx).toFixed(2)} ${rightSockY.toFixed(2)}` +
    `L${(leftSockX + sockRx).toFixed(2)} ${leftSockY.toFixed(2)}` +
    `A${sockRx.toFixed(2)} ${sockRy.toFixed(2)} 0 0 1 ${(leftSockX - sockRx).toFixed(2)} ${leftSockY.toFixed(2)}` +
    `H-220Z`

  const bodyTopGradId = `sm-body-top-${uid}`
  const bodyLeftGradId = `sm-body-left-${uid}`
  const bodyRightGradId = `sm-body-right-${uid}`
  const badgeGradId = `sm-badge-${uid}`
  const shackleGradId = `sm-shackle-grad-${uid}`
  const shackleClipId = `sm-shackle-clip-${uid}`
  const socketClipId = `sm-socket-clip-${uid}`
  const glowId = `sm-glow-${uid}`

  return <svg viewBox="0 0 660 611" fill="none" role="img"
    aria-label="Isometric animated padlock secrets manager entering a 5-dot PIN and unlocking"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={bodyTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyTopLight}/>
        <stop offset="100%" stopColor={colors.bodyTopShade}/>
      </linearGradient>
      <linearGradient id={bodyLeftGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyLeftLight}/>
        <stop offset="100%" stopColor={colors.bodyLeftShade}/>
      </linearGradient>
      <linearGradient id={bodyRightGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyRightLight}/>
        <stop offset="100%" stopColor={colors.bodyRightShade}/>
      </linearGradient>
      <linearGradient id={badgeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.badgeLight}/>
        <stop offset="100%" stopColor={colors.badgeDark}/>
      </linearGradient>
      <linearGradient id={shackleGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.shackleStops[0]}/>
        <stop offset="35%" stopColor={colors.shackleStops[1]}/>
        <stop offset="72%" stopColor={colors.shackleStops[2]}/>
        <stop offset="100%" stopColor={colors.shackleStops[3]}/>
      </linearGradient>
      <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="3.6"/>
      </filter>
      <clipPath id={shackleClipId}>
        <path d={SHACKLE.silhouette}/>
      </clipPath>
      <clipPath id={socketClipId}>
        <path d={socketClipPath}/>
      </clipPath>
    </defs>

    {running && <Clock progress={progress} hovering={hovering}/>}

    <motion.g className="secrets-manager-art" transform="translate(330 398)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Soft ground shadow beneath padlock */}
      <path d={shadowLoop} fill={colors.shadow} opacity={colors === dark ? '.24' : '.09'}/>

      {/* Isometric rounded rectangular padlock body */}
      <RoundedBox aC={0} bC={0} ha={BODY_HA} hb={BODY_HB} c0={BODY_C0} c1={BODY_C1} r={BODY_R}
        top={`url(#${bodyTopGradId})`} left={`url(#${bodyLeftGradId})`} right={`url(#${bodyRightGradId})`}
        outline={colors.outline} strokeWidth={2.1}/>
      {/* Subtle top-rim bevel highlight */}
      <path d={topRimLoop} fill="none" stroke={colors.bevelHi} strokeWidth="1.25" opacity=".62"/>

      {/* Front-left face UI: circular keyhole badge + 5-dot PIN pill */}
      <g transform={`matrix(1 ${slope} 0 1 ${faceX.toFixed(2)} ${faceY.toFixed(2)})`}>
        {/* Circular charcoal keyhole badge */}
        <g transform="translate(0 -22)">
          {/* Soft blurred outer neon green halo when unlocked */}
          <motion.circle cx="0" cy="0" r="32" fill="none" stroke={colors.lamp} strokeWidth="7"
            filter={`url(#${glowId})`} style={{ opacity: badgeHaloOpacity }}/>
          {/* Dark charcoal badge body */}
          <circle cx="0" cy="0" r="30" fill={`url(#${badgeGradId})`} stroke={colors.badgeRim} strokeWidth="2"/>
          {/* Subtle inner rim specular arc */}
          <path d="M-21 -16A26 26 0 0 1 18 -19" fill="none" stroke={colors.bevelHi} strokeWidth="1.4"
            strokeLinecap="round" opacity=".24"/>
          {/* Crisp neon green rim on unlock */}
          <motion.circle cx="0" cy="0" r="30.5" fill="none" stroke={colors.activeLamp} strokeWidth="2.8"
            style={{ opacity: unlockGlow }}/>
          {/* White keyhole silhouette */}
          <circle cx="0" cy="-5.5" r="7.2" fill={colors.keyholeFill}/>
          <path d="M-3.4 -1.5L-5.6 12.5Q-5.8 14.5 -3.8 14.5H3.8Q5.8 14.5 5.6 12.5L3.4 -1.5Z"
            fill={colors.keyholeFill}/>
        </g>

        {/* Rounded horizontal password/PIN input pill */}
        <g transform="translate(0 38)">
          {/* Soft blurred outer neon green halo when unlocked */}
          <motion.rect x="-66" y="-16" width="132" height="32" rx="16" fill="none" stroke={colors.lamp}
            strokeWidth="6.5" filter={`url(#${glowId})`} style={{ opacity: pillHaloOpacity }}/>
          {/* Pill container */}
          <rect x="-65" y="-15" width="130" height="30" rx="15" fill={colors.pillFill}
            stroke={colors.pillStroke} strokeWidth="2"/>
          {/* Subtle recessed inner top-edge bevel */}
          <rect x="-62" y="-12.5" width="124" height="25" rx="12.5" fill="none"
            stroke={colors.pillInner} strokeWidth="1.2"/>
          {/* Subtle neon green inner tint on unlock */}
          <motion.rect x="-64" y="-14" width="128" height="28" rx="14" fill={colors.lamp}
            style={{ opacity: pillTintOpacity }}/>
          {/* Bright neon green pill border on unlock */}
          <motion.rect x="-65" y="-15" width="130" height="30" rx="15" fill="none"
            stroke={colors.activeLamp} strokeWidth="2.6" style={{ opacity: unlockGlow }}/>

          {/* 5 sequential password dots */}
          {DOT_XS.map((cx, i) => (
            <PinDot key={cx} cx={cx} cy={0} index={i} progress={progress} colors={colors}/>
          ))}
        </g>
      </g>

      {/* Recessed circular socket holes on the top face */}
      {[
        { cx: leftSockX, cy: leftSockY },
        { cx: rightSockX, cy: rightSockY }
      ].map(({ cx, cy }, i) => <g key={i}>
        <ellipse cx={cx} cy={cy} rx={sockRx + 3} ry={sockRy + 1.8} fill="none"
          stroke={colors.socketRim} strokeWidth="1.6"/>
        <ellipse cx={cx} cy={cy} rx={sockRx} ry={sockRy} fill={colors.socketInterior}
          stroke={colors.outline} strokeWidth="1.7"/>
      </g>)}

      {/* Thick 3D U-shaped silver/grey metallic shackle, clipped to emerge from the sockets */}
      <g clipPath={`url(#${socketClipId})`}>
        <motion.g style={{ transform: shackleTransform }}>
          {/* Base metallic fill */}
          <path d={SHACKLE.silhouette} fill={`url(#${shackleGradId})`}/>

          {/* Cylindrical 3D shading clipped cleanly inside the shackle silhouette */}
          <g clipPath={`url(#${shackleClipId})`}>
            <path d={SHACKLE.shadowPath} stroke={colors.shackleShadow} strokeWidth="11"
              strokeLinecap="round" strokeLinejoin="round" opacity=".48"/>
            <path d={SHACKLE.highlightPath} stroke={colors.shackleHighlight} strokeWidth="5.5"
              strokeLinecap="round" strokeLinejoin="round" opacity=".68"/>
          </g>

          {/* Crisp metallic outer outline */}
          <path d={SHACKLE.silhouette} fill="none" stroke={colors.outline} strokeWidth="2.1"
            strokeLinejoin="round"/>
        </motion.g>
      </g>
    </motion.g>
  </svg>
}
