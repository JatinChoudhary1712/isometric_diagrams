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
  deckTop: '#e7ebf0',
  deckLeft: '#d5dbe3',
  deckRight: '#c3cbd5',
  podTop: '#ffffff',
  podLeft: '#f3f5f8',
  podRight: '#dfe4eb',
  podHex: '#8d96a3',
  podBar: '#9ca5b2',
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
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  deckTop: '#3a3f47',
  deckLeft: '#2d3138',
  deckRight: '#23272d',
  podTop: '#484e57',
  podLeft: '#373c44',
  podRight: '#292d34',
  podHex: '#9ba3b0',
  podBar: '#858e9c',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.8 }: {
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

function ContainerPod({ aC, bC, active, showFrontBar, colors, syncGlow, activeGlow }: {
  aC: number, bC: number, active?: boolean, showFrontBar?: boolean,
  colors: Palette, syncGlow?: MotionValue<number>, activeGlow?: MotionValue<number>
}) {
  const ha = 26
  const hb = 26
  const c0 = 16
  const c1 = 76
  const [barX0, barY0] = proj(aC - 16, bC - hb, c0 + 13)
  const [barX1, barY1] = proj(aC + 2, bC - hb, c0 + 13)

  return <g>
    <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={c0} c1={c1} r={8}
      top={active ? colors.activeTop : colors.podTop}
      left={active ? colors.activeLeft : colors.podLeft}
      right={active ? colors.activeRight : colors.podRight}
      outline={active ? colors.activeOutline : colors.outline}
      strokeWidth={1.85}/>
    {/* Hexagon pod emblem on top face */}
    <path d={isoHexPath(aC, bC, c1, 11.5)} fill="none"
      stroke={active ? colors.activeHex : colors.podHex} strokeWidth="2.4" strokeLinejoin="round"/>
    {active && activeGlow && <motion.path d={isoHexPath(aC, bC, c1, 11.5)} fill="none"
      stroke={colors.activeLamp} strokeWidth="2.4" strokeLinejoin="round" style={{ opacity: activeGlow }}/>}
    {/* Front-left status indicator bar */}
    {showFrontBar && <>
      <line x1={barX0} y1={barY0} x2={barX1} y2={barY1}
        stroke={active ? colors.activeBar : colors.podBar} strokeWidth="4.4" strokeLinecap="round"/>
      {active && activeGlow && <motion.line x1={barX0} y1={barY0} x2={barX1} y2={barY1}
        stroke={colors.activeLamp} strokeWidth="4.4" strokeLinecap="round" style={{ opacity: activeGlow }}/>}
      {!active && syncGlow && <motion.line x1={barX0} y1={barY0} x2={barX1} y2={barY1}
        stroke={colors.lamp} strokeWidth="4.4" strokeLinecap="round" style={{ opacity: syncGlow }}/>}
    </>}
  </g>
}

// 3x3 grid sorted back-to-front by (a - b)
const GRID_COORDS = [-62, 0, 62] as const
const STATIC_PODS = GRID_COORDS.flatMap(a =>
  GRID_COORDS.map(b => ({ a, b }))
)
  .filter(({ a, b }) => !(a === 62 && b === -62))
  .sort((p1, p2) => (p1.a - p1.b) - (p2.a - p2.b))

const cycleDuration = 4800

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
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing the active dark pod lifted cleanly above its dashed slot
  const progress = useMotionValue(.40)
  const hovering = useMotionValue(0)

  // Front charcoal pod lifts up (0.14–0.32), holds elevated (0.32–0.52), settles smoothly (0.52–0.70)
  const liftAmount = useTransform(progress, p => {
    if (p < .14 || p > .70) return 0
    if (p < .32) return 54 * easeInOut((p - .14) / .18)
    if (p < .52) return 54
    return 54 * (1 - easeInOut((p - .52) / .18))
  })
  const activePodTransform = useTransform(liftAmount, y => `matrix(1, 0, 0, 1, 0, ${(-y).toFixed(2)})`)
  const slotVisible = useTransform(liftAmount, y => Math.min(1, y / 16))
  const activeGlow = useTransform(progress, p => bell(p, .22, .42, .68))
  const syncGlowFront = useTransform(progress, p => bell(p, .68, .77, .88))
  const syncGlowBack = useTransform(progress, p => bell(p, .74, .83, .94))

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric 3x3 container cluster with an active container deploying into its slot"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="container-cluster-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Raised inner cluster tray / deck */}
      <RoundedBox aC={0} bC={0} ha={114} hb={114} c0={0} c1={16} r={18}
        top={colors.deckTop} left={colors.deckLeft} right={colors.deckRight}
        outline={colors.outline} strokeWidth={2}/>

      {/* 8 white container pods rendered strictly back-to-front */}
      {STATIC_PODS.map(({ a, b }) => (
        <ContainerPod
          key={`${a}_${b}`}
          aC={a}
          bC={b}
          showFrontBar={b === -62}
          colors={colors}
          syncGlow={a === 0 ? syncGlowFront : syncGlowBack}
        />
      ))}

      {/* Dashed empty slot revealed beneath the front charcoal container pod when lifted */}
      <motion.g style={{ opacity: slotVisible }}>
        <path d={roundedDiamondPath(62, -62, 24, 24, 17, 7)}
          fill={colors.slotFill} stroke={colors.slotStroke} strokeWidth="2.1"
          strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round"/>
        <motion.path d={roundedDiamondPath(62, -62, 24, 24, 17, 7)}
          fill={colors.lamp} fillOpacity=".12" stroke={colors.lamp} strokeWidth="2.1"
          strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round"
          style={{ opacity: activeGlow }}/>
      </motion.g>

      {/* Active charcoal container pod lifting and seating cleanly into the front slot */}
      <motion.g style={{ transform: activePodTransform }}>
        <ContainerPod aC={62} bC={-62} active showFrontBar colors={colors} activeGlow={activeGlow}/>
      </motion.g>
    </motion.g>
  </svg>
}
