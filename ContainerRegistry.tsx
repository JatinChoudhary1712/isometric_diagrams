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
  baseTop: ['#ffffff', '#eef1f6'],
  pinstripe: '#c9ced6',
  highlight: '#ffffff',
  shadow: '#2b323b',
  outline: '#565d67',
  craneTopGrad: ['#ffffff', '#edf0f5'],
  craneLeftGrad: ['#f7f9fb', '#e6ebf1'],
  craneTop: '#ffffff',
  craneLeft: '#f3f5f7',
  craneRight: '#dce0e6',
  cranePad: '#cfd5dd',
  craneWindow: '#b6bec8',
  craneSlot: '#9ea7b3',
  cable: '#5d6570',
  spreaderTop: '#dfe4ea',
  spreaderSide: '#b8c0ca',
  boxTopGrad: ['#ffffff', '#edf1f6'],
  boxLeftGrad: ['#f7f9fb', '#e8ecf2'],
  boxTop: '#ffffff',
  boxLeft: '#f2f4f7',
  boxRight: '#dfe3e8',
  boxRib: '#b9c1cb',
  darkTopGrad: ['#5b6472', '#424954'],
  darkLeftGrad: ['#464e59', '#323841'],
  darkTop: '#4e5662',
  darkLeft: '#3c434d',
  darkRight: '#2c3139',
  darkRib: '#68717e',
  darkOutline: '#2a2f36',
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
  craneTopGrad: ['#4e4e4e', '#3a3a3a'],
  craneLeftGrad: ['#3c3c3c', '#2d2d2d'],
  craneTop: '#434343',
  craneLeft: '#343434',
  craneRight: '#262626',
  cranePad: '#2c2c2c',
  craneWindow: '#5c636e',
  craneSlot: '#6c737d',
  cable: '#a6aeb8',
  spreaderTop: '#565d67',
  spreaderSide: '#3a4048',
  boxTopGrad: ['#484848', '#363636'],
  boxLeftGrad: ['#393939', '#2a2a2a'],
  boxTop: '#3e3e3e',
  boxLeft: '#313131',
  boxRight: '#232323',
  boxRib: '#585f68',
  darkTopGrad: ['#606976', '#48505b'],
  darkLeftGrad: ['#4a515c', '#353b44'],
  darkTop: '#545c67',
  darkLeft: '#404650',
  darkRight: '#2d323a',
  darkRib: '#8c95a2',
  darkOutline: '#a8a8a8',
  lamp: '#00ff66',
  activeLamp: '#66ff99'
}

type Palette = typeof light

function BasePlate({ width, height, corner, palette, topFill, pinstripe, highlight, isDark }: {
  width: number, height: number, corner: number, palette: string[], topFill?: string, pinstripe: string, highlight: string, isDark: boolean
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

// Shipping container dimensions
const haBox = 24
const hbBox = 60
const hBox = 52
const colA = [-42, 16, 74]

type RegistryFills = {
  boxTop: string
  boxLeft: string
  darkTop: string
  darkLeft: string
  glowFilter: string
  rimLight: string
  rimDark: string
}

function ShippingContainer({ aC, c0, isDark, colors, fills }: {
  aC: number, c0: number, isDark?: boolean, colors: Palette, fills: RegistryFills
}) {
  const b0 = -hbBox
  const b1 = hbBox
  const c1 = c0 + hBox
  const ribColor = isDark ? colors.darkRib : colors.boxRib
  const outline = isDark ? colors.darkOutline : colors.outline
  const top = isDark ? fills.darkTop : fills.boxTop
  const left = isDark ? fills.darkLeft : fills.boxLeft
  const right = isDark ? colors.darkRight : colors.boxRight
  const ribCount = 9

  return <g>
    <RoundedBox aC={aC} bC={0} ha={haBox} hb={hbBox} c0={c0} c1={c1} r={4}
      top={top} left={left} right={right} outline={outline} strokeWidth={1.8}
      rimHighlight={isDark ? fills.rimDark : fills.rimLight}/>
    {/* Front cargo door double seam + latch bars */}
    <g stroke={ribColor} strokeWidth="2.1" strokeLinecap="round">
      <line x1={proj(aC, b0, c0 + 8)[0]} y1={proj(aC, b0, c0 + 8)[1]}
        x2={proj(aC, b0, c1 - 8)[0]} y2={proj(aC, b0, c1 - 8)[1]} strokeWidth="1.4"/>
      <line x1={proj(aC - 10, b0, c0 + 10)[0]} y1={proj(aC - 10, b0, c0 + 10)[1]}
        x2={proj(aC - 10, b0, c1 - 10)[0]} y2={proj(aC - 10, b0, c1 - 10)[1]}/>
      <line x1={proj(aC + 10, b0, c0 + 10)[0]} y1={proj(aC + 10, b0, c0 + 10)[1]}
        x2={proj(aC + 10, b0, c1 - 10)[0]} y2={proj(aC + 10, b0, c1 - 10)[1]}/>
    </g>
    {/* Vertical corrugated ribs along the long right wall */}
    <g stroke={ribColor} strokeWidth="2.2" strokeLinecap="round">
      {Array.from({ length: ribCount }, (_, i) => {
        const b = b0 + 12 + i * ((hbBox * 2 - 24) / (ribCount - 1))
        return <line key={i}
          x1={proj(aC + haBox, b, c0 + 8)[0]} y1={proj(aC + haBox, b, c0 + 8)[1]}
          x2={proj(aC + haBox, b, c1 - 8)[0]} y2={proj(aC + haBox, b, c1 - 8)[1]}/>
      })}
    </g>
    {/* Glowing bright green registry tag dot on the active dark container */}
    {isDark && <circle cx={proj(aC + 16, b0, c1 - 10)[0]} cy={proj(aC + 16, b0, c1 - 10)[1]}
      r="2.9" fill={colors.activeLamp} filter={fills.glowFilter}/>}
  </g>
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)
const aMid = colA[1] // 16
const aRight = colA[2] // 74
const cSeated = hBox // 52 (resting flush on top of bottom row)
const cLifted = 128 // clear vertical separation above both bottom row & left stack (104)
const boomBottom = 208

// Computes active container (a, cBottom) along the hoist → transfer → lower → return loop
function sampleCrane(p: number): [number, number] {
  if (p < .18) {
    // Hoist up from middle column
    return [aMid, cSeated + (cLifted - cSeated) * easeInOut(p / .18)]
  }
  if (p < .38) {
    // Slide right above right column
    return [aMid + (aRight - aMid) * easeInOut((p - .18) / .20), cLifted]
  }
  if (p < .50) {
    // Lower onto right column
    return [aRight, cLifted - (cLifted - cSeated) * easeInOut((p - .38) / .12)]
  }
  if (p < .58) {
    // Brief seated lock on right column
    return [aRight, cSeated]
  }
  if (p < .72) {
    // Hoist back up from right column
    return [aRight, cSeated + (cLifted - cSeated) * easeInOut((p - .58) / .14)]
  }
  if (p < .88) {
    // Slide back left above middle column
    return [aRight - (aRight - aMid) * easeInOut((p - .72) / .16), cLifted]
  }
  if (p < .96) {
    // Lower onto middle column
    return [aMid, cLifted - (cLifted - cSeated) * easeInOut((p - .88) / .08)]
  }
  return [aMid, cSeated]
}

function ActiveCraneLoad({ progress, colors, fills, shadowFilter }: {
  progress: MotionValue<number>, colors: Palette, fills: RegistryFills, shadowFilter: string
}) {
  const trolleyTransform = useTransform(progress, p => {
    const [a] = sampleCrane(p)
    const [x, y] = proj(a, 0, boomBottom)
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })

  const containerTransform = useTransform(progress, p => {
    const [a, c] = sampleCrane(p)
    const [x, y] = proj(a, 0, c)
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })

  const shadowTransform = useTransform(progress, p => {
    const [a] = sampleCrane(p)
    const [x, y] = proj(a, 0, cSeated)
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })

  const shadowOpacity = useTransform(progress, p => {
    const [, c] = sampleCrane(p)
    const lift = c - cSeated
    return Math.max(.06, .18 - lift * .0016)
  })

  const cableBottomY = useTransform(progress, p => {
    const [, c] = sampleCrane(p)
    return boomBottom - (c + hBox + 7)
  })

  const cable1D = useTransform(cableBottomY, dy => `M${pt(0, -11, -14)}L${pt(0, -11, -dy)}`)
  const cable2D = useTransform(cableBottomY, dy => `M${pt(0, 11, -14)}L${pt(0, 11, -dy)}`)

  const lockGlow = useTransform(progress, p => {
    if ((p >= .48 && p <= .60) || p >= .95 || p <= .03) return 1
    return 0
  })

  return <>
    {/* Dynamic cast shadow gliding across the bottom container row */}
    <motion.g style={{ transform: shadowTransform, opacity: shadowOpacity }}>
      <path fill={colors.shadow} filter={shadowFilter} d={boxFace(-22, -56, 0, 22, -56, 0, 22, 56, 0, -22, 56, 0)}/>
    </motion.g>

    {/* Subtle dashed vertical alignment guide showing lifted air gap above the container stack */}
    <motion.g stroke={colors.lamp} strokeWidth="1.9" strokeDasharray="4 4" strokeLinecap="round"
      style={{
        opacity: useTransform(progress, p => {
          const [, c] = sampleCrane(p)
          return Math.min(.75, Math.max(0, (c - cSeated - 6) / 28))
        })
      }}>
      <motion.path d={useTransform(progress, p => {
        const [a, c] = sampleCrane(p)
        return `M${pt(a - 14, -44, cSeated)}L${pt(a - 14, -44, c)}`
      })}/>
      <motion.path d={useTransform(progress, p => {
        const [a, c] = sampleCrane(p)
        return `M${pt(a + 14, -44, cSeated)}L${pt(a + 14, -44, c)}`
      })}/>
    </motion.g>

    {/* Trolley carriage & taut hoist cables hanging underneath the boom */}
    <motion.g style={{ transform: trolleyTransform }}>
      <RoundedBox aC={0} bC={0} ha={18} hb={14} c0={-16} c1={0} r={4}
        top={colors.spreaderTop} left={colors.spreaderTop} right={colors.spreaderSide} outline={colors.outline} strokeWidth={1.6}/>
      <motion.path d={cable1D} stroke={colors.cable} strokeWidth="2.4" strokeLinecap="round"/>
      <motion.path d={cable2D} stroke={colors.cable} strokeWidth="2.4" strokeLinecap="round"/>
    </motion.g>

    {/* Suspended dark active container + spreader bar */}
    <motion.g style={{ transform: containerTransform }}>
      <ShippingContainer aC={0} c0={0} isDark colors={colors} fills={fills}/>
      {/* Magnetic spreader clamp on top of the active container */}
      <RoundedBox aC={0} bC={0} ha={16} hb={44} c0={hBox} c1={hBox + 9} r={6}
        top={colors.spreaderTop} left={colors.spreaderTop} right={colors.spreaderSide}
        outline={colors.outline} strokeWidth={1.6} rimHighlight={fills.rimLight}/>
      <motion.path stroke={colors.activeLamp} strokeWidth="3" strokeLinecap="round"
        filter={fills.glowFilter}
        d={`M${pt(0, -18, hBox + 9.2)}L${pt(0, 18, hBox + 9.2)}`} style={{ opacity: lockGlow }}/>
    </motion.g>
  </>
}

const cycleDuration = 5400

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.85 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type ContainerRegistryProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function ContainerRegistry({ theme = 'system', paused = false, style, ...props }: ContainerRegistryProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const isDarkTheme = theme === 'system' ? prefersDark : theme === 'dark'
  const colors = isDarkTheme ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Initial frame shows the dark container suspended cleanly between columns
  const progress = useMotionValue(.30)
  const hovering = useMotionValue(0)
  const mastA = -94
  const beaconPulse = useTransform(progress, p => .45 + .55 * Math.sin(p * Math.PI * 6) ** 2)

  const baseTopId = `cr-btop-${uid}`
  const craneTopId = `cr-ctop-${uid}`
  const craneLeftId = `cr-cleft-${uid}`
  const boxTopId = `cr-xtop-${uid}`
  const boxLeftId = `cr-xleft-${uid}`
  const darkTopId = `cr-dtop-${uid}`
  const darkLeftId = `cr-dleft-${uid}`
  const shadowFilterId = `cr-shd-${uid}`
  const glowFilterId = `cr-glow-${uid}`
  const rimLight = isDarkTheme ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)'
  const rimDark = 'rgba(255,255,255,0.20)'
  const fills: RegistryFills = {
    boxTop: `url(#${boxTopId})`,
    boxLeft: `url(#${boxLeftId})`,
    darkTop: `url(#${darkTopId})`,
    darkLeft: `url(#${darkLeftId})`,
    glowFilter: `url(#${glowFilterId})`,
    rimLight,
    rimDark
  }

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric container registry with animated gantry crane moving a shipping container"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTop[0]}/>
        <stop offset="100%" stopColor={colors.baseTop[1]}/>
      </linearGradient>
      <linearGradient id={craneTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.craneTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.craneTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={craneLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.craneLeftGrad[0]}/>
        <stop offset="100%" stopColor={colors.craneLeftGrad[1]}/>
      </linearGradient>
      <linearGradient id={boxTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.boxTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.boxTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={boxLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.boxLeftGrad[0]}/>
        <stop offset="100%" stopColor={colors.boxLeftGrad[1]}/>
      </linearGradient>
      <linearGradient id={darkTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.darkTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.darkTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={darkLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.darkLeftGrad[0]}/>
        <stop offset="100%" stopColor={colors.darkLeftGrad[1]}/>
      </linearGradient>
      <filter id={shadowFilterId} x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur stdDeviation="4"/>
      </filter>
      <filter id={glowFilterId} x="-45%" y="-45%" width="190%" height="190%">
        <feGaussianBlur stdDeviation="3.2" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="container-registry-art" transform="translate(330 390)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={286} height={28} corner={26} palette={colors.base} topFill={`url(#${baseTopId})`}
        pinstripe={colors.pinstripe} highlight={colors.highlight} isDark={isDarkTheme}/>
      {/* Soft blurred floor contact shadows under crane base and container columns */}
      <g filter={`url(#${shadowFilterId})`} opacity={isDarkTheme ? '.26' : '.10'}>
        <path fill={colors.shadow}
          d={boxFace(-118, -26, -1, -68, -26, -1, -68, 26, -1, -118, 26, -1)}/>
        {colA.map(a =>
          <path key={`s-${a}`} fill={colors.shadow}
            d={boxFace(a - haBox - 3, -hbBox - 3, -1, a + haBox + 6, -hbBox - 3, -1, a + haBox + 7, hbBox + 5, -1, a - haBox - 3, hbBox + 5, -1)}/>
        )}
      </g>
      {/* Crane mast anchor base pad */}
      <RoundedBox aC={mastA} bC={0} ha={24} hb={24} c0={0} c1={16} r={7}
        top={colors.cranePad} left={`url(#${craneLeftId})`} right={colors.craneRight}
        outline={colors.outline} strokeWidth={1.8} rimHighlight={rimLight}/>
      {/* Vertical gantry mast tower */}
      <RoundedBox aC={mastA} bC={0} ha={16} hb={16} c0={16} c1={boomBottom} r={5}
        top={`url(#${craneTopId})`} left={`url(#${craneLeftId})`} right={colors.craneRight}
        outline={colors.outline} strokeWidth={1.9} rimHighlight={rimLight}/>
      {/* Control cab window with glass glint, access vents & glowing beacon LED on mast front face */}
      <g transform={`translate(${proj(mastA, -16, 108)[0].toFixed(2)} ${proj(mastA, -16, 108)[1].toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
        <rect x="-9" y="-44" width="18" height="24" rx="4" fill={colors.craneWindow} stroke={colors.outline} strokeWidth="1.2"/>
        <path d="M-5.5 -40 L2.5 -40 L-5.5 -28 Z" fill={colors.highlight} opacity={isDarkTheme ? '.16' : '.42'}/>
        {[0, 11, 22].map(y =>
          <rect key={y} x="-7" y={y} width="14" height="3.2" rx="1.6" fill={colors.craneSlot}/>
        )}
        <circle cx="0" cy="-64" r="3" fill={colors.lamp} opacity=".45"/>
        <motion.circle cx="0" cy="-64" r="3.5" fill={colors.activeLamp}
          filter={`url(#${glowFilterId})`} style={{ opacity: beaconPulse }}/>
      </g>
      {/* Left stacked white container column (2 high) */}
      <ShippingContainer aC={colA[0]} c0={0} colors={colors} fills={fills}/>
      <ShippingContainer aC={colA[0]} c0={hBox} colors={colors} fills={fills}/>
      {/* Middle and right bottom white containers */}
      <ShippingContainer aC={colA[1]} c0={0} colors={colors} fills={fills}/>
      <ShippingContainer aC={colA[2]} c0={0} colors={colors} fills={fills}/>
      {/* Animated trolley, cables, spreader bar & dark active container */}
      <ActiveCraneLoad progress={progress} colors={colors} fills={fills} shadowFilter={`url(#${shadowFilterId})`}/>
      {/* Horizontal cantilever boom arm (drawn above trolley carriage) */}
      <RoundedBox aC={-4} bC={0} ha={108} hb={17} c0={boomBottom} c1={boomBottom + 26} r={6}
        top={`url(#${craneTopId})`} left={`url(#${craneLeftId})`} right={colors.craneRight}
        outline={colors.outline} strokeWidth={2} rimHighlight={rimLight}/>
      {/* Subtle rail slot groove along front face of boom */}
      <path stroke={colors.craneSlot} strokeWidth="3.2" strokeLinecap="round" opacity=".6"
        d={`M${pt(-90, -17, boomBottom + 10)}L${pt(88, -17, boomBottom + 10)}`}/>
    </motion.g>
  </svg>
}
