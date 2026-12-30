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
  baseTopStops: ['#ffffff', '#f4f6f9'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#565d67',
  bevelLight: '#ffffff',
  plinthTopStops: ['#f7f9fb', '#e6ebf1'],
  plinthLeftStops: ['#edf0f5', '#dce1e8'],
  plinthRightStops: ['#dde2e9', '#cbd1dc'],
  panelTopStops: ['#ffffff', '#f1f4f8'],
  panelLeftStops: ['#fbfcfd', '#eef1f6'],
  panelRightStops: ['#e4e8ee', '#d2d7e0'],
  recessFill: '#eef1f6',
  recessStroke: '#cdd3dc',
  trackWell: '#cfd5df',
  trackWellShadow: '#aeb6c4',
  trackFill: '#8d96a5',
  trackCharcoal: '#343B44',
  tick: '#8e97a6',
  tickMajor: '#5e6673',
  knobSilverSide: ['#dde3ec', '#f6f8fb', '#c0c8d4', '#9aa4b3'],
  knobSilverFace: ['#ffffff', '#eef2f7', '#dce2eb'],
  knobSilverRing: '#ffffff',
  knobSilverDimple: '#9ca5b3',
  knobDarkSide: ['#3f4754', '#566070', '#2b313a', '#1d2128'],
  knobDarkFace: ['#4d5766', '#343B44', '#252a32'],
  knobDarkRing: '#7c8798',
  knobDarkDimple: '#646e7d',
  lamp: '#00e65c',
  activeLamp: '#39ff14',
  lampCore: '#e6ffef'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  baseTopStops: ['#35383e', '#2a2d32'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  bevelLight: '#737c8b',
  plinthTopStops: ['#40454e', '#32363d'],
  plinthLeftStops: ['#32363d', '#25282e'],
  plinthRightStops: ['#262930', '#1b1e23'],
  panelTopStops: ['#494f59', '#393e46'],
  panelLeftStops: ['#3a3f48', '#2d3138'],
  panelRightStops: ['#2a2e35', '#1e2127'],
  recessFill: '#24282f',
  recessStroke: '#4c5360',
  trackWell: '#181b20',
  trackWellShadow: '#101216',
  trackFill: '#6d7686',
  trackCharcoal: '#343B44',
  tick: '#6f7887',
  tickMajor: '#a6afbd',
  knobSilverSide: ['#48505d', '#6d7787', '#353b45', '#242830'],
  knobSilverFace: ['#757f90', '#5a6373', '#454c59'],
  knobSilverRing: '#9ba5b6',
  knobSilverDimple: '#262b33',
  knobDarkSide: ['#272c35', '#424a58', '#1c2027', '#111418'],
  knobDarkFace: ['#414956', '#2e343e', '#1f232a'],
  knobDarkRing: '#6c7688',
  knobDarkDimple: '#586170',
  lamp: '#00ff66',
  activeLamp: '#66ff99',
  lampCore: '#eafff2'
}

type Palette = typeof light

type FtDefs = {
  baseTop: string
  plinthTop: string
  plinthLeft: string
  plinthRight: string
  panelTop: string
  panelLeft: string
  panelRight: string
  knobSilverSide: string
  knobSilverFace: string
  knobDarkSide: string
  knobDarkFace: string
  glow: string
  isDark: boolean
}

function BasePlate({ width, height, corner, palette, pinstripe, topFill, rimHighlight, isDark }: {
  width: number, height: number, corner: number, palette: string[], pinstripe: string,
  topFill: string, rimHighlight: string, isDark: boolean
}) {
  const [, left, right, outline] = palette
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

  const topLoop = `M${edge} 0${frontRight(0)}${frontLeft(0)}
    Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
    L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
    L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`

  return <g stroke={outline} strokeWidth="2.3" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={topFill} d={topLoop}/>
    <path transform="scale(.982)" fill="none" stroke={rimHighlight} strokeWidth="1.2" opacity={isDark ? .4 : .85} d={topLoop}/>
    <path transform="scale(.945)" fill="none" stroke={pinstripe} strokeWidth="1.5" d={topLoop}/>
  </g>
}

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, bevel, bevelOpacity = .8, strokeWidth = 1.95 }: {
  aC: number, bC: number, ha: number, hb: number, c0: number, c1: number, r: number,
  top: string, left: string, right: string, outline: string, bevel?: string, bevelOpacity?: number, strokeWidth?: number
}) {
  const buildTopLoop = (pad: number, rr: number, c: number) => {
    const a0 = aC - ha + pad
    const a1 = aC + ha - pad
    const b0 = bC - hb + pad
    const b1 = bC + hb - pad
    return `M${pt(a0 + rr, b0, c)}L${pt(a1 - rr, b0, c)}Q${pt(a1, b0, c)} ${pt(a1, b0 + rr, c)}
      L${pt(a1, b1 - rr, c)}Q${pt(a1, b1, c)} ${pt(a1 - rr, b1, c)}
      L${pt(a0 + rr, b1, c)}Q${pt(a0, b1, c)} ${pt(a0, b1 - rr, c)}
      L${pt(a0, b0 + rr, c)}Q${pt(a0, b0, c)} ${pt(a0 + rr, b0, c)}Z`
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
    <path fill={top} d={buildTopLoop(0, r, c1)}/>
    {bevel && <path fill="none" stroke={bevel} strokeWidth="1.15" opacity={bevelOpacity}
      d={buildTopLoop(1.4, Math.max(1.5, r - 1.1), c1)}/>}
  </g>
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

// Track geometry in front-left face coordinates (y = -44 is top, y = 44 is bottom).
const trackTop = -44
const trackBot = 44
const trackWidth = 10

type SliderSpec = {
  x: number
  isMaster: boolean
  sampleY: (p: number) => number
}

// Staggered smooth 4.8s tuning waves across all 4 faders; master charcoal slider tunes to optimal alignment.
const sliders: SliderSpec[] = [
  {
    x: -54,
    isMaster: false,
    sampleY: p => 2 + 21 * Math.sin(p * Math.PI * 2 + .35)
  },
  {
    x: -22,
    isMaster: false,
    sampleY: p => -4 + 22 * Math.sin(p * Math.PI * 2 + 2.1)
  },
  {
    x: 10,
    isMaster: false,
    sampleY: p => 4 + 20 * Math.sin(p * Math.PI * 2 + 3.8)
  },
  {
    x: 42,
    isMaster: true,
    sampleY: p => {
      // Smoothly rises from lower position (y=22) to optimal alignment (y=-22), holds, then glides back
      if (p < .36) return 22 - 44 * easeInOut(p / .36)
      if (p < .62) return -22
      return -22 + 44 * easeInOut((p - .62) / .38)
    }
  }
]

// Glow intensity peaks smoothly while the master charcoal slider holds near optimal alignment.
function masterAlignmentGlow(p: number) {
  if (p <= .22 || p >= .78) return 0
  if (p < .38) return easeInOut((p - .22) / .16)
  if (p <= .62) return 1
  return 1 - easeInOut((p - .62) / .16)
}

function SliderChannel({ spec, progress, colors, defs }: {
  spec: SliderSpec, progress: MotionValue<number>, colors: Palette, defs: FtDefs
}) {
  const { x, isMaster, sampleY } = spec
  const knobY = useTransform(progress, sampleY)
  const knobTransform = useTransform(knobY, y => `matrix(1, 0, 0, 1, 0, ${y.toFixed(2)})`)
  const fillTop = useTransform(knobY, y => y)
  const fillHeight = useTransform(knobY, y => Math.max(0, trackBot - y))
  const glowOpacity = useTransform(progress, p => (isMaster ? masterAlignmentGlow(p) : 0))

  // 3D extruded circular knob: back circle at (0, 0) on the panel face, front cap at (dx, dy).
  // Exact perpendicular tangent angles (atan2(dy, dx) ± PI/2) guarantee a seamless G1 cylinder hull
  // with zero protruding ears or cusps.
  const r = 11.6
  const dx = -6.6
  const dy = 6.86
  const theta = Math.atan2(dy, dx)
  const t1 = theta + Math.PI / 2
  const t2 = theta - Math.PI / 2
  const bx1 = r * Math.cos(t1)
  const by1 = r * Math.sin(t1)
  const bx2 = r * Math.cos(t2)
  const by2 = r * Math.sin(t2)
  const fx1 = dx + bx1
  const fy1 = dy + by1
  const fx2 = dx + bx2
  const fy2 = dy + by2
  // Both arcs sweep counter-clockwise (sweep=0) so the front arc follows the front rim (theta)
  // and the back arc follows the outer rear silhouette (theta - PI), matching tangent directions exactly.
  const barrelPath = `M${bx1.toFixed(2)} ${by1.toFixed(2)}L${fx1.toFixed(2)} ${fy1.toFixed(2)}A${r} ${r} 0 0 0 ${fx2.toFixed(2)} ${fy2.toFixed(2)}L${bx2.toFixed(2)} ${by2.toFixed(2)}A${r} ${r} 0 0 0 ${bx1.toFixed(2)} ${by1.toFixed(2)}Z`

  return <g>
    {/* Subtle right-edge bevel catchlight on recessed track */}
    <rect x={x - trackWidth / 2 + .9} y={trackTop + .8} width={trackWidth} height={trackBot - trackTop} rx={trackWidth / 2}
      fill={colors.bevelLight} opacity={defs.isDark ? .26 : .82}/>
    {/* Recessed vertical slider groove */}
    <rect x={x - trackWidth / 2} y={trackTop} width={trackWidth} height={trackBot - trackTop} rx={trackWidth / 2}
      fill={colors.trackWell} stroke={colors.trackWellShadow} strokeWidth="1.15"/>
    {/* Subtle inner upper shadow lip inside track groove */}
    <rect x={x - trackWidth / 2 + 1.2} y={trackTop + 1} width={trackWidth - 2.4} height="5" rx="2.5"
      fill={colors.shadow} opacity={defs.isDark ? .32 : .1}/>
    {/* Lower active filled bar rising cleanly from track bottom to knob */}
    <motion.rect x={x - trackWidth / 2 + 1.4} width={trackWidth - 2.8} rx={(trackWidth - 2.8) / 2}
      fill={isMaster ? colors.trackCharcoal : colors.trackFill}
      style={{ y: fillTop, height: fillHeight }}/>
    {/* Master slider neon green active track glow when optimally aligned */}
    {isMaster && (
      <motion.g style={{ opacity: glowOpacity }}>
        <motion.rect x={x - trackWidth / 2} width={trackWidth} rx={trackWidth / 2}
          fill={colors.lamp} opacity={defs.isDark ? '.78' : '.62'} filter={`url(#${defs.glow})`}
          style={{ y: fillTop, height: fillHeight }}/>
        <motion.rect x={x - trackWidth / 2 + 1.4} width={trackWidth - 2.8} rx={(trackWidth - 2.8) / 2}
          fill={colors.lamp} style={{ y: fillTop, height: fillHeight }}/>
        <motion.rect x={x - 1.3} width="2.6" rx="1.3" fill={colors.lampCore} opacity=".78"
          style={{ y: fillTop, height: fillHeight }}/>
      </motion.g>
    )}
    {/* 3D extruded circular slider knob */}
    <g transform={`translate(${x} 0)`}>
      <motion.g style={{ transform: knobTransform }}>
        {/* Soft cast shadow onto panel face */}
        <ellipse cx="1.8" cy="3.4" rx={r + 1.4} ry={r + .8} fill={colors.shadow} opacity={defs.isDark ? .38 : .13}/>
        {/* Seamless cylindrical extruded side wall */}
        <path d={barrelPath}
          fill={isMaster ? defs.knobDarkSide : defs.knobSilverSide}
          stroke={colors.outline} strokeWidth="1.5" strokeLinejoin="round"/>
        {/* Front circular knob cap */}
        <circle cx={dx} cy={dy} r={r}
          fill={isMaster ? defs.knobDarkFace : defs.knobSilverFace}
          stroke={colors.outline} strokeWidth="1.55"/>
        {/* Crisp inner bevel ring */}
        <circle cx={dx} cy={dy} r={r - 2.1} fill="none"
          stroke={isMaster ? colors.knobDarkRing : colors.knobSilverRing}
          strokeWidth="1.15" opacity={defs.isDark ? .52 : .85}/>
        {/* Recessed center tactile dimple with subtle lower catchlight */}
        <circle cx={dx + .4} cy={dy + .5} r="3.4" fill={colors.bevelLight} opacity={isMaster ? .16 : (defs.isDark ? .22 : .75)}/>
        <circle cx={dx} cy={dy} r="3.3"
          fill={isMaster ? colors.knobDarkDimple : colors.knobSilverDimple} opacity=".62"/>
        {/* Master knob bright neon green rim & core glow at optimal alignment */}
        {isMaster && (
          <motion.g style={{ opacity: glowOpacity }}>
            <circle cx={dx} cy={dy} r={r - 1.3} fill="none" stroke={colors.activeLamp} strokeWidth="3"
              opacity={defs.isDark ? '.82' : '.65'} filter={`url(#${defs.glow})`}/>
            <circle cx={dx} cy={dy} r={r - 1.6} fill="none" stroke={colors.activeLamp} strokeWidth="1.75"/>
            <circle cx={dx} cy={dy} r="4.2" fill={colors.lamp}
              opacity={defs.isDark ? '.82' : '.65'} filter={`url(#${defs.glow})`}/>
            <circle cx={dx} cy={dy} r="3.3" fill={colors.activeLamp}/>
            <circle cx={dx - .5} cy={dy - .5} r="1.35" fill={colors.lampCore} opacity=".9"/>
          </motion.g>
        )}
      </motion.g>
    </g>
  </g>
}

const cycleDuration = 4800

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.65 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type FineTuningProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function FineTuning({ theme = 'system', paused = false, style, ...props }: FineTuningProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const isDark = colors === dark
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  const progress = useMotionValue(.45)
  const hovering = useMotionValue(0)
  const masterGlow = useTransform(progress, masterAlignmentGlow)

  const baseTopId = `ft-base-top-${uid}`
  const plinthTopId = `ft-plinth-top-${uid}`
  const plinthLeftId = `ft-plinth-left-${uid}`
  const plinthRightId = `ft-plinth-right-${uid}`
  const panelTopId = `ft-panel-top-${uid}`
  const panelLeftId = `ft-panel-left-${uid}`
  const panelRightId = `ft-panel-right-${uid}`
  const knobSilverSideId = `ft-ks-side-${uid}`
  const knobSilverFaceId = `ft-ks-face-${uid}`
  const knobDarkSideId = `ft-kd-side-${uid}`
  const knobDarkFaceId = `ft-kd-face-${uid}`
  const glowId = `ft-glow-${uid}`

  const defs: FtDefs = {
    baseTop: `url(#${baseTopId})`,
    plinthTop: `url(#${plinthTopId})`,
    plinthLeft: `url(#${plinthLeftId})`,
    plinthRight: `url(#${plinthRightId})`,
    panelTop: `url(#${panelTopId})`,
    panelLeft: `url(#${panelLeftId})`,
    panelRight: `url(#${panelRightId})`,
    knobSilverSide: `url(#${knobSilverSideId})`,
    knobSilverFace: `url(#${knobSilverFaceId})`,
    knobDarkSide: `url(#${knobDarkSideId})`,
    knobDarkFace: `url(#${knobDarkFaceId})`,
    glow: glowId,
    isDark
  }

  // Upright panel front-left face center: b = -14, c = (14 + 152) / 2 = 83
  const [faceX, faceY] = proj(0, -14, 83)
  const ticks = Array.from({ length: 9 }, (_, i) => -42 + i * 10.5)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric fine-tuning equalizer panel with animated sliders"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTopStops[0]}/>
        <stop offset="100%" stopColor={colors.baseTopStops[1]}/>
      </linearGradient>
      <linearGradient id={plinthTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthTopStops[0]}/>
        <stop offset="100%" stopColor={colors.plinthTopStops[1]}/>
      </linearGradient>
      <linearGradient id={plinthLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.plinthLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={plinthRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthRightStops[0]}/>
        <stop offset="100%" stopColor={colors.plinthRightStops[1]}/>
      </linearGradient>
      <linearGradient id={panelTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.panelTopStops[0]}/>
        <stop offset="100%" stopColor={colors.panelTopStops[1]}/>
      </linearGradient>
      <linearGradient id={panelLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.panelLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.panelLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={panelRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.panelRightStops[0]}/>
        <stop offset="100%" stopColor={colors.panelRightStops[1]}/>
      </linearGradient>
      <linearGradient id={knobSilverSideId} x1="15%" y1="15%" x2="85%" y2="85%">
        <stop offset="0%" stopColor={colors.knobSilverSide[0]}/>
        <stop offset="28%" stopColor={colors.knobSilverSide[1]}/>
        <stop offset="72%" stopColor={colors.knobSilverSide[2]}/>
        <stop offset="100%" stopColor={colors.knobSilverSide[3]}/>
      </linearGradient>
      <linearGradient id={knobSilverFaceId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.knobSilverFace[0]}/>
        <stop offset="55%" stopColor={colors.knobSilverFace[1]}/>
        <stop offset="100%" stopColor={colors.knobSilverFace[2]}/>
      </linearGradient>
      <linearGradient id={knobDarkSideId} x1="15%" y1="15%" x2="85%" y2="85%">
        <stop offset="0%" stopColor={colors.knobDarkSide[0]}/>
        <stop offset="28%" stopColor={colors.knobDarkSide[1]}/>
        <stop offset="72%" stopColor={colors.knobDarkSide[2]}/>
        <stop offset="100%" stopColor={colors.knobDarkSide[3]}/>
      </linearGradient>
      <linearGradient id={knobDarkFaceId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.knobDarkFace[0]}/>
        <stop offset="52%" stopColor={colors.knobDarkFace[1]}/>
        <stop offset="100%" stopColor={colors.knobDarkFace[2]}/>
      </linearGradient>
      <filter id={glowId} x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="3.8"/>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="fine-tuning-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}
        topFill={defs.baseTop} rimHighlight={colors.bevelLight} isDark={isDark}/>

      {/* Multi-layered soft contact shadow under plinth */}
      <path fill={colors.shadow} opacity={isDark ? .22 : .055}
        d={boxFace(-112, -37, 0, 116, -37, 0, 118, 37, 0, -112, 37, 0)}/>
      <path fill={colors.shadow} opacity={isDark ? .32 : .11}
        d={boxFace(-105, -31, 0, 108, -31, 0, 110, 31, 0, -105, 31, 0)}/>

      {/* Centered plinth along the a-axis */}
      <RoundedBox aC={0} bC={0} ha={104} hb={30} c0={0} c1={16} r={12}
        top={defs.plinthTop} left={defs.plinthLeft} right={defs.plinthRight}
        outline={colors.outline} bevel={colors.bevelLight} bevelOpacity={isDark ? .38 : .82} strokeWidth={1.95}/>

      {/* Ambient occlusion contact shadow where the upright panel seats on the plinth */}
      <path fill={colors.shadow} opacity={isDark ? .36 : .12}
        d={boxFace(-94, -17, 16, 97, -17, 16, 98, 17, 16, -94, 17, 16)}/>

      {/* Upright thin rounded isometric fader/equalizer panel */}
      <RoundedBox aC={0} bC={0} ha={92} hb={14} c0={14} c1={152} r={11}
        top={defs.panelTop} left={defs.panelLeft} right={defs.panelRight}
        outline={colors.outline} bevel={colors.bevelLight} bevelOpacity={isDark ? .45 : .92} strokeWidth={2}/>

      {/* Front-left face details projected cleanly into the (a, c) isometric plane */}
      <g transform={`translate(${faceX.toFixed(2)} ${faceY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
        {/* Recessed face bezel */}
        <rect x="-78" y="-56" width="156" height="112" rx="8"
          fill={colors.recessFill} stroke={colors.recessStroke} strokeWidth="1.25"/>
        <path d="M-71 55.2H71" stroke={colors.bevelLight} strokeWidth="1.15" strokeLinecap="round" opacity={isDark ? .3 : .82}/>

        {/* Calibration tick marks along the right edge */}
        <g strokeLinecap="round">
          {ticks.map((y, i) => {
            const major = i % 2 === 0
            const optimal = i === 2 // aligns with y = -21 (optimal alignment target)
            return <g key={i}>
              <line x1={major ? 59 : 63} y1={y} x2="71" y2={y}
                stroke={major ? colors.tickMajor : colors.tick} strokeWidth={major ? 1.8 : 1.3} opacity={major ? .85 : .65}/>
              {optimal && (
                <motion.g style={{ opacity: masterGlow }}>
                  <line x1="58" y1={y} x2="71.5" y2={y} stroke={colors.activeLamp} strokeWidth="3.2"
                    opacity={isDark ? '.82' : '.68'} filter={`url(#${defs.glow})`}/>
                  <line x1="59" y1={y} x2="71" y2={y} stroke={colors.activeLamp} strokeWidth="2.1"/>
                </motion.g>
              )}
            </g>
          })}
        </g>

        {/* Four vertical slider tracks with active bars & 3D extruded knobs */}
        {sliders.map(spec => (
          <SliderChannel key={spec.x} spec={spec} progress={progress} colors={colors} defs={defs}/>
        ))}
      </g>
    </motion.g>
  </svg>
}
