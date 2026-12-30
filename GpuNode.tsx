import { useSyncExternalStore, type SVGProps } from 'react'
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
  pcbTop: '#f8f9fb',
  pcbLeft: '#f0f2f5',
  pcbRight: '#dce0e6',
  pinPad: '#cfd5dd',
  pinTop: '#ffffff',
  pinSide: '#d7dce3',
  interposerTop: '#d7dce3',
  interposerLeft: '#c7ced7',
  interposerRight: '#b3bac5',
  dieTop: '#3e4550',
  dieLeft: '#303640',
  dieRight: '#242931',
  diePin: '#d9dee5',
  dieGrid: '#8f98a6',
  dieCore: '#cfd5de',
  hbmIdleTop: '#ffffff',
  hbmIdleLeft: '#f2f4f7',
  hbmIdleRight: '#dce0e6',
  hbmActiveTop: '#343b44',
  hbmActiveLeft: '#2c323a',
  hbmActiveRight: '#242930',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  pcbTop: '#383c42',
  pcbLeft: '#2c2f35',
  pcbRight: '#202328',
  pinPad: '#555c66',
  pinTop: '#4b5058',
  pinSide: '#2c3036',
  interposerTop: '#494f58',
  interposerLeft: '#373c44',
  interposerRight: '#262a30',
  dieTop: '#1e2228',
  dieLeft: '#16191e',
  dieRight: '#0f1216',
  diePin: '#8e96a2',
  dieGrid: '#646c78',
  dieCore: '#c8cfd8',
  hbmIdleTop: '#464b54',
  hbmIdleLeft: '#363b42',
  hbmIdleRight: '#272b30',
  hbmActiveTop: '#1d2128',
  hbmActiveLeft: '#15181d',
  hbmActiveRight: '#0e1014',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.9 }: {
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

function StandoffPin({ a, b, c0, colors }: { a: number, b: number, c0: number, colors: Palette }) {
  const [x, y] = proj(a, b, c0)
  const h = 16
  const rx = 8.5
  const ry = 4.6
  return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} stroke={colors.outline} strokeWidth="1.6" strokeLinejoin="round">
    <path fill={colors.pinSide} d={`M${-rx} ${-h}V0A${rx} ${ry} 0 0 0 ${rx} 0V${-h}Z`}/>
    <ellipse cx="0" cy={-h} rx={rx} ry={ry} fill={colors.pinTop}/>
  </g>
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

// Synchronized 5.0s power-up → lift → process → descend → power-down timeline (t in seconds).
const pairWindows: { onStart: number, onEnd: number, offStart: number, offEnd: number }[] = [
  { onStart: .30, onEnd: .70, offStart: 4.30, offEnd: 4.70 }, // Pair 0 (activates 0.5s, deactivates last ~4.5s)
  { onStart: .80, onEnd: 1.20, offStart: 3.80, offEnd: 4.20 }, // Pair 1 (activates 1.0s, deactivates second ~4.0s)
  { onStart: 1.30, onEnd: 1.70, offStart: 3.35, offEnd: 3.75 } // Pair 2 (activates 1.5s, deactivates first ~3.5s)
]

function pairActivation(p: number, pairIndex: number) {
  const t = p * 5
  const { onStart, onEnd, offStart, offEnd } = pairWindows[pairIndex]
  if (t <= onStart || t >= offEnd) return 0
  if (t < onEnd) return easeInOut((t - onStart) / (onEnd - onStart))
  if (t <= offStart) return 1
  return 1 - easeInOut((t - offStart) / (offEnd - offStart))
}

// GPU rises smoothly once all 6 cubes are active (1.7–2.2s), holds (2.2–2.8s), then descends (2.8–3.3s).
function gpuLiftAmount(p: number) {
  const t = p * 5
  if (t <= 1.7 || t >= 3.3) return 0
  if (t < 2.2) return easeInOut((t - 1.7) / .5)
  if (t <= 2.8) return 1
  return 1 - easeInOut((t - 2.8) / .5)
}

// Stationary HBM cube: strictly colour transition (#FFFFFF ↔ #343B44) in synchronized opposite pairs.
function HbmBlock({ aC, bC, pair, progress, colors }: {
  aC: number, bC: number, pair: number, progress: MotionValue<number>, colors: Palette
}) {
  const intensity = useTransform(progress, p => pairActivation(p, pair))

  const ha = 19
  const hb = 18
  const c0 = 34
  const c1 = 62
  const r = 5

  return <g>
    {/* Idle white block */}
    <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={c0} c1={c1} r={r}
      top={colors.hbmIdleTop} left={colors.hbmIdleLeft} right={colors.hbmIdleRight}
      outline={colors.outline} strokeWidth={1.75}/>
    {/* Active charcoal (#343B44) overlay */}
    <motion.g style={{ opacity: intensity }}>
      <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={c0} c1={c1} r={r}
        top={colors.hbmActiveTop} left={colors.hbmActiveLeft} right={colors.hbmActiveRight}
        outline={colors.outline} strokeWidth={1.75}/>
      {/* Subtle bright green HBM status pip */}
      <path fill={colors.activeLamp}
        d={boxFace(aC - 7, bC - 3, c1 + .5, aC + 7, bC - 3, c1 + .5, aC + 7, bC + 3, c1 + .5, aC - 7, bC + 3, c1 + .5)}/>
    </motion.g>
  </g>
}

function CentralGpuDie({ progress, colors }: { progress: MotionValue<number>, colors: Palette }) {
  const ha = 28
  const hb = 68
  const c0 = 34
  const c1 = 56
  const [cx, cy] = proj(0, 0, c1)
  // Triggered strictly by full activation of all 6 cubes: 14px smooth vertical rise & return.
  const liftAmt = useTransform(progress, gpuLiftAmount)
  const liftY = useTransform(liftAmt, v => -14 * v)
  const liftTransform = useTransform(liftY, dy => `matrix(1, 0, 0, 1, 0, ${dy.toFixed(2)})`)
  const shadowOpacity = useTransform(liftAmt, v => .22 - .12 * v)
  // Green LED ramps from dim idle (0.22) to full brightness (1.0) during elevated processing.
  const coreGlow = useTransform(liftAmt, v => .22 + .78 * v)

  return <g>
    {/* Grounded soft shadow on the interposer bed beneath the floating die */}
    <motion.path fill={colors.shadow} style={{ opacity: shadowOpacity }}
      d={boxFace(-ha - 1, -hb - 1, c0, ha + 2, -hb - 1, c0, ha + 2, hb + 2, c0, -ha - 1, hb + 2, c0)}/>
    <motion.g style={{ transform: liftTransform }}>
      <RoundedBox aC={0} bC={0} ha={ha} hb={hb} c0={c0} c1={c1} r={6}
        top={colors.dieTop} left={colors.dieLeft} right={colors.dieRight}
        outline={colors.outline} strokeWidth={1.9}/>
      {/* Fine side ball-grid pin ticks along the front-left edge */}
      <g stroke={colors.diePin} strokeWidth="2.1" strokeLinecap="round" opacity=".82">
        {Array.from({ length: 6 }, (_, i) => {
          const a = -ha + 8 + i * ((ha * 2 - 16) / 5)
          return <line key={i} x1={proj(a, -hb, c0 + 3)[0]} y1={proj(a, -hb, c0 + 3)[1]}
            x2={proj(a, -hb, c0 + 8)[0]} y2={proj(a, -hb, c0 + 8)[1]}/>
        })}
      </g>
      {/* Top tensor-core lattice meshes & central compute core */}
      <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) matrix(1 ${slope} 1 ${-slope} 0 0)`}>
        {/* Two # lattice grids flanking the center core */}
        {[-36, 36].map(v => <g key={v} stroke={colors.dieGrid} strokeWidth="2" strokeLinecap="round" opacity=".9">
          <line x1="-10" y1={v - 16} x2="-10" y2={v + 16}/>
          <line x1="10" y1={v - 16} x2="10" y2={v + 16}/>
          <line x1="-18" y1={v - 8} x2="18" y2={v - 8}/>
          <line x1="-18" y1={v + 8} x2="18" y2={v + 8}/>
        </g>)}
        {/* Subtle bright green pulse on tensor lattice */}
        <motion.g stroke={colors.activeLamp} strokeWidth="1.8" strokeLinecap="round" style={{ opacity: coreGlow }}>
          <line x1="-10" y1="-44" x2="10" y2="-44"/>
          <line x1="-10" y1="44" x2="10" y2="44"/>
        </motion.g>
        {/* Central silicon core pad */}
        <rect x="-12" y="-11" width="24" height="22" rx="4" fill={colors.dieCore}/>
        <motion.rect x="-6" y="-5" width="12" height="10" rx="2" fill={colors.activeLamp} style={{ opacity: coreGlow }}/>
      </g>
    </motion.g>
  </g>
}

// Opposite cubes share the same pair index so each pair activates/deactivates simultaneously.
const backHbm: { a: number, b: number, pair: number }[] = [
  { a: -56, b: 46, pair: 0 },
  { a: -56, b: 0, pair: 1 },
  { a: -56, b: -46, pair: 2 }
]
const frontHbm: { a: number, b: number, pair: number }[] = [
  { a: 56, b: 46, pair: 0 },
  { a: 56, b: 0, pair: 1 },
  { a: 56, b: -46, pair: 2 }
]

const cycleDuration = 5000

function Clock({ progress }: { progress: MotionValue<number> }) {
  useAnimationFrame((_, delta) => {
    progress.set((progress.get() + delta / cycleDuration) % 1)
  })
  return null
}

export type GpuNodeProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function GpuNode({ theme = 'system', paused = false, style, ...props }: GpuNodeProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start at 0s (idle) when animating, or show active processing state (2.5s) when paused/reduced-motion.
  const progress = useMotionValue(running ? 0 : .5)
  const padCoords = [-72, -54, -36, -18, 0, 18, 36, 54, 72]

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric GPU node silicon package with synchronized HBM power-up and lift"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock progress={progress}/>}
    <motion.g className="gpu-node-art" transform="translate(330 356)">
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Subtle contact shadow under PCB substrate */}
      <path fill={colors.shadow} opacity=".08"
        d={boxFace(-120, -120, 0, 122, -120, 0, 124, 122, 0, -120, 122, 0)}/>
      {/* Lower PCB carrier plate */}
      <RoundedBox aC={0} bC={0} ha={116} hb={116} c0={0} c1={18} r={14}
        top={colors.pcbTop} left={colors.pcbLeft} right={colors.pcbRight} outline={colors.outline} strokeWidth={2}/>
      {/* Perimeter contact pin pads along both front edges */}
      <g fill={colors.pinPad}>
        {padCoords.map(a =>
          <path key={`fl-${a}`} d={boxFace(a - 5, -104, 18, a + 5, -104, 18, a + 5, -90, 18, a - 5, -90, 18)}/>
        )}
        {padCoords.map(b =>
          <path key={`fr-${b}`} d={boxFace(90, b - 5, 18, 104, b - 5, 18, 104, b + 5, 18, 90, b + 5, 18)}/>
        )}
      </g>
      {/* Rear, left, and right corner mounting standoffs */}
      <StandoffPin a={-100} b={100} c0={18} colors={colors}/>
      <StandoffPin a={-100} b={-100} c0={18} colors={colors}/>
      <StandoffPin a={100} b={100} c0={18} colors={colors}/>
      {/* Raised silicon interposer bed */}
      <RoundedBox aC={0} bC={0} ha={84} hb={84} c0={18} c1={34} r={11}
        top={colors.interposerTop} left={colors.interposerLeft} right={colors.interposerRight}
        outline={colors.outline} strokeWidth={1.9}/>
      {/* Back-left row of 3 HBM memory stacks */}
      {backHbm.map(h =>
        <HbmBlock key={`${h.a}-${h.b}`} aC={h.a} bC={h.b} pair={h.pair} progress={progress} colors={colors}/>
      )}
      {/* Central dark slate compute GPU die */}
      <CentralGpuDie progress={progress} colors={colors}/>
      {/* Front-right row of 3 HBM memory stacks */}
      {frontHbm.map(h =>
        <HbmBlock key={`${h.a}-${h.b}`} aC={h.a} bC={h.b} pair={h.pair} progress={progress} colors={colors}/>
      )}
      {/* Front-most corner mounting standoff */}
      <StandoffPin a={100} b={-100} c0={18} colors={colors}/>
    </motion.g>
  </svg>
}
