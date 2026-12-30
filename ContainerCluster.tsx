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
  baseTop: ['#ffffff', '#eef1f6'],
  pinstripe: '#c9ced6',
  highlight: '#ffffff',
  shadow: '#2b323b',
  outline: '#565d67',
  deckTopGrad: ['#eef1f5', '#dce2ea'],
  deckTop: '#e7ebf0',
  deckLeft: '#d5dbe3',
  deckRight: '#c3cbd5',
  podTopGrad: ['#ffffff', '#eef2f6'],
  podLeftGrad: ['#f7f9fb', '#e8edf3'],
  podTop: '#ffffff',
  podLeft: '#f3f5f8',
  podRight: '#dfe4eb',
  podHex: '#8d96a3',
  podBar: '#9ca5b2',
  activeTopGrad: ['#525c6b', '#3a424d'],
  activeLeftGrad: ['#3e4652', '#2b313a'],
  activeTop: '#454e5a',
  activeLeft: '#343B44',
  activeRight: '#2a3038',
  activeOutline: '#242930',
  activeHex: '#e6ebf2',
  activeBar: '#b6c0ce',
  slotFill: '#cfd6df',
  slotStroke: '#7d8694',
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
  deckTopGrad: ['#434953', '#31363e'],
  deckTop: '#3a3f47',
  deckLeft: '#2d3138',
  deckRight: '#23272d',
  podTopGrad: ['#525964', '#3f454e'],
  podLeftGrad: ['#404650', '#30353d'],
  podTop: '#484e57',
  podLeft: '#373c44',
  podRight: '#292d34',
  podHex: '#9ba3b0',
  podBar: '#858e9c',
  activeTopGrad: ['#2f353f', '#1d2228'],
  activeLeftGrad: ['#232830', '#161a20'],
  activeTop: '#242930',
  activeLeft: '#1b1f25',
  activeRight: '#14171c',
  activeOutline: '#c2c9d4',
  activeHex: '#edf1f7',
  activeBar: '#9aa4b2',
  slotFill: '#2b3038',
  slotStroke: '#7a8391',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.8, rimHighlight }: {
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

function isoHexPath(aC: number, bC: number, c: number, radius: number) {
  const pts: string[] = []
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3 + Math.PI / 6
    pts.push(pt(aC + radius * Math.cos(ang), bC + radius * Math.sin(ang), c))
  }
  return `M${pts.join('L')}Z`
}

function roundedDiamondPath(aC: number, bC: number, ha: number, hb: number, c: number, r: number) {
  const a0 = aC - ha
  const a1 = aC + ha
  const b0 = bC - hb
  const b1 = bC + hb
  return `M${pt(a0 + r, b0, c)}L${pt(a1 - r, b0, c)}Q${pt(a1, b0, c)} ${pt(a1, b0 + r, c)}
    L${pt(a1, b1 - r, c)}Q${pt(a1, b1, c)} ${pt(a1 - r, b1, c)}
    L${pt(a0 + r, b1, c)}Q${pt(a0, b1, c)} ${pt(a0, b1 - r, c)}
    L${pt(a0, b0 + r, c)}Q${pt(a0, b0, c)} ${pt(a0 + r, b0, c)}Z`
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

function bell(p: number, start: number, peak: number, end: number) {
  if (p <= start || p >= end) return 0
  if (p < peak) return easeInOut((p - start) / (peak - start))
  return 1 - easeInOut((p - peak) / (end - peak))
}

type ClusterFills = {
  podTop: string
  podLeft: string
  activeTop: string
  activeLeft: string
  glowFilter: string
  rimLight: string
  rimDark: string
}

function ContainerPod({ aC, bC, active, showFrontBar, colors, fills, hexGlow, barGlow }: {
  aC: number, bC: number, active?: boolean, showFrontBar?: boolean,
  colors: Palette, fills: ClusterFills, hexGlow: MotionValue<number>, barGlow?: MotionValue<number>
}) {
  const ha = 26
  const hb = 26
  const c0 = 16
  const c1 = 76
  const [barX0, barY0] = proj(aC - 16, bC - hb, c0 + 13)
  const [barX1, barY1] = proj(aC + 2, bC - hb, c0 + 13)
  const hexPath = isoHexPath(aC, bC, c1, 11.5)

  return <g>
    {/* Subtle grounded contact shadow on the cluster deck for seated pods */}
    {!active && <path fill={colors.shadow} opacity=".11"
      d={roundedDiamondPath(aC + 1, bC + 1, ha + 1.5, hb + 1.5, c0 + .2, 8.5)}/>}
    <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={c0} c1={c1} r={8}
      top={active ? fills.activeTop : fills.podTop}
      left={active ? fills.activeLeft : fills.podLeft}
      right={active ? colors.activeRight : colors.podRight}
      outline={active ? colors.activeOutline : colors.outline}
      strokeWidth={1.85}
      rimHighlight={active ? fills.rimDark : fills.rimLight}/>
    {/* Hexagon pod emblem on top face with progressive neon green light-up & halo */}
    <path d={hexPath} fill="none"
      stroke={active ? colors.activeHex : colors.podHex} strokeWidth="2.4" strokeLinejoin="round"/>
    <motion.path d={hexPath} fill={colors.lamp} fillOpacity=".24"
      stroke={colors.activeLamp} strokeWidth="2.8" strokeLinejoin="round"
      filter={fills.glowFilter} style={{ opacity: hexGlow }}/>
    {/* Front-left status indicator bar with neon halo */}
    {showFrontBar && <>
      <line x1={barX0} y1={barY0} x2={barX1} y2={barY1}
        stroke={active ? colors.activeBar : colors.podBar} strokeWidth="4.4" strokeLinecap="round"/>
      <motion.line x1={barX0} y1={barY0} x2={barX1} y2={barY1}
        stroke={colors.activeLamp} strokeWidth="4.4" strokeLinecap="round"
        filter={fills.glowFilter} style={{ opacity: barGlow ?? hexGlow }}/>
    </>}
  </g>
}

// 3x3 grid sorted back-to-front by (a - b), tagged with Manhattan wave ring distance (1..4) from front pod (62, -62)
const GRID_COORDS = [-62, 0, 62] as const
const STATIC_PODS = GRID_COORDS.flatMap(a =>
  GRID_COORDS.map(b => ({
    a,
    b,
    ring: Math.round((62 - a) / 62 + (b + 62) / 62)
  }))
)
  .filter(({ a, b }) => !(a === 62 && b === -62))
  .sort((p1, p2) => (p1.a - p1.b) - (p2.a - p2.b))

// Progressive wave envelope for ring d (0..4) while the front block is seated down (0.44..0.95)
function waveGlow(p: number, ring: number) {
  const onStart = .44 + ring * .065
  const onEnd = onStart + .07
  const offStart = .82 + ring * .018
  const offEnd = offStart + .08
  if (p < onStart || p > offEnd) return 0
  if (p < onEnd) return easeInOut((p - onStart) / (onEnd - onStart))
  if (p < offStart) return 1
  return 1 - easeInOut((p - offStart) / (offEnd - offStart))
}

const cycleDuration = 5200

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type ContainerClusterProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function ContainerCluster({ theme = 'system', paused = false, style, ...props }: ContainerClusterProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const isDarkTheme = theme === 'system' ? prefersDark : theme === 'dark'
  const colors = isDarkTheme ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start at a frame showing the progressive hexagon wave lighting up while the block is seated
  const progress = useMotionValue(.66)
  const hovering = useMotionValue(0)

  // Front charcoal pod lifts up (0.02–0.16), holds elevated (0.16–0.30), settles cleanly down (0.30–0.44)
  const liftAmount = useTransform(progress, p => {
    if (p < .02 || p > .44) return 0
    if (p < .16) return 54 * easeInOut((p - .02) / .14)
    if (p < .30) return 54
    return 54 * (1 - easeInOut((p - .30) / .14))
  })
  const activePodTransform = useTransform(liftAmount, y => `matrix(1, 0, 0, 1, 0, ${(-y).toFixed(2)})`)
  const slotVisible = useTransform(liftAmount, y => Math.min(1, y / 16))
  const liftGlow = useTransform(progress, p => bell(p, .06, .23, .44))

  // Progressive hexagon glow across rings 0..4 once the front block is seated down (0.44..0.95)
  const ring0Glow = useTransform(progress, p => Math.max(bell(p, .08, .23, .44), waveGlow(p, 0)))
  const ring1Glow = useTransform(progress, p => waveGlow(p, 1))
  const ring2Glow = useTransform(progress, p => waveGlow(p, 2))
  const ring3Glow = useTransform(progress, p => waveGlow(p, 3))
  const ring4Glow = useTransform(progress, p => waveGlow(p, 4))
  const ringGlows = [ring0Glow, ring1Glow, ring2Glow, ring3Glow, ring4Glow]

  const baseTopId = `cc-btop-${uid}`
  const deckTopId = `cc-dtop-${uid}`
  const podTopId = `cc-ptop-${uid}`
  const podLeftId = `cc-pleft-${uid}`
  const actTopId = `cc-atop-${uid}`
  const actLeftId = `cc-aleft-${uid}`
  const shadowFilterId = `cc-shd-${uid}`
  const glowFilterId = `cc-glow-${uid}`
  const rimLight = isDarkTheme ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)'
  const rimDark = 'rgba(255,255,255,0.20)'
  const fills: ClusterFills = {
    podTop: `url(#${podTopId})`,
    podLeft: `url(#${podLeftId})`,
    activeTop: `url(#${actTopId})`,
    activeLeft: `url(#${actLeftId})`,
    glowFilter: `url(#${glowFilterId})`,
    rimLight,
    rimDark
  }

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric 3x3 container cluster with an active container deploying into its slot"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTop[0]}/>
        <stop offset="100%" stopColor={colors.baseTop[1]}/>
      </linearGradient>
      <linearGradient id={deckTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.deckTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.deckTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={podTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.podTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.podTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={podLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.podLeftGrad[0]}/>
        <stop offset="100%" stopColor={colors.podLeftGrad[1]}/>
      </linearGradient>
      <linearGradient id={actTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.activeTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.activeTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={actLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.activeLeftGrad[0]}/>
        <stop offset="100%" stopColor={colors.activeLeftGrad[1]}/>
      </linearGradient>
      <filter id={shadowFilterId} x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur stdDeviation="4.5"/>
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
    <motion.g className="container-cluster-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} topFill={`url(#${baseTopId})`}
        pinstripe={colors.pinstripe} highlight={colors.highlight} isDark={isDarkTheme}/>

      {/* Soft contact shadow beneath the inner cluster deck */}
      <path fill={colors.shadow} opacity={isDarkTheme ? '.26' : '.10'} filter={`url(#${shadowFilterId})`}
        d={roundedDiamondPath(2, 2, 118, 118, -2, 18)}/>

      {/* Raised inner cluster tray / deck */}
      <RoundedBox aC={0} bC={0} ha={114} hb={114} c0={0} c1={16} r={18}
        top={`url(#${deckTopId})`} left={colors.deckLeft} right={colors.deckRight}
        outline={colors.outline} strokeWidth={2} rimHighlight={rimLight}/>

      {/* 8 white container pods rendered strictly back-to-front with progressive hexagon wave */}
      {STATIC_PODS.map(({ a, b, ring }) => (
        <ContainerPod
          key={`${a}_${b}`}
          aC={a}
          bC={b}
          showFrontBar={b === -62}
          colors={colors}
          fills={fills}
          hexGlow={ringGlows[ring]}
        />
      ))}

      {/* Dashed empty slot revealed beneath the front charcoal container pod when lifted */}
      <motion.g style={{ opacity: slotVisible }}>
        <path d={roundedDiamondPath(62, -62, 24, 24, 17, 7)}
          fill={colors.slotFill} stroke={colors.slotStroke} strokeWidth="2.1"
          strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round"/>
        <motion.path d={roundedDiamondPath(62, -62, 24, 24, 17, 7)}
          fill={colors.lamp} fillOpacity=".14" stroke={colors.lamp} strokeWidth="2.2"
          strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round"
          filter={`url(#${glowFilterId})`} style={{ opacity: liftGlow }}/>
      </motion.g>

      {/* Active charcoal container pod lifting and seating cleanly into the front slot */}
      <motion.g style={{ transform: activePodTransform }}>
        <ContainerPod aC={62} bC={-62} active showFrontBar colors={colors} fills={fills} hexGlow={ring0Glow}/>
      </motion.g>
    </motion.g>
  </svg>
}
