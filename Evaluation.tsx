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
  deskTop: '#ffffff',
  deskLeft: '#f5f7f9',
  deskRight: '#dde1e7',
  plateBg: '#dfe4eb',
  plateLine: '#5c6470',
  figureHi: '#ffffff',
  figureMid: '#eff2f5',
  figureShade: '#d3d8e0',
  stick: '#777f8b',
  paddleWhite: '#ffffff',
  paddleWhiteSide: '#d7dce3',
  paddleWhiteCheck: '#525a66',
  paddleDark: '#3f4651',
  paddleDarkSide: '#2c3139',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  deskTop: '#414141',
  deskLeft: '#333333',
  deskRight: '#242424',
  plateBg: '#262a30',
  plateLine: '#cfd5de',
  figureHi: '#5a606a',
  figureMid: '#454a52',
  figureShade: '#2e3238',
  stick: '#8c94a0',
  paddleWhite: '#464b54',
  paddleWhiteSide: '#2d3138',
  paddleWhiteCheck: '#e2e6ec',
  paddleDark: '#1c2026',
  paddleDarkSide: '#111418',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.95 }: {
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

const easeOutBack = (t: number) => {
  const c1 = 1.65
  const c3 = c1 + 1
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
}
const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

// Computes lift progress (0 = hidden behind desk, 1 = raised high) for each judge sequentially
function paddleRaise(p: number, start: number) {
  const riseEnd = start + .13
  const lowerStart = .78
  const lowerEnd = .92
  if (p < start) return 0
  if (p < riseEnd) return easeOutBack((p - start) / .13)
  if (p < lowerStart) return 1
  if (p < lowerEnd) return 1 - easeInOut((p - lowerStart) / (lowerEnd - lowerStart))
  return 0
}

function JudgeAndPaddle({ a, start, highlight, progress, colors, gradId }: {
  a: number, start: number, highlight?: boolean, progress: MotionValue<number>, colors: Palette, gradId: string
}) {
  const bJudge = 24
  const [jx, jy] = proj(a, bJudge, 0)
  // Position each approval paddle centered cleanly above its judge's head (clear of all avatars).
  const [px, py] = proj(a, bJudge + 4, 198)

  const lift = useTransform(progress, p => paddleRaise(p, start))
  const paddleTransform = useTransform(lift, l => `matrix(1, 0, 0, 1, 0, ${((1 - l) * 116).toFixed(2)})`)
  const paddleOpacity = useTransform(lift, l => Math.min(1, l * 3.5))

  const bg = highlight ? colors.paddleDark : colors.paddleWhite
  const side = highlight ? colors.paddleDarkSide : colors.paddleWhiteSide
  const check = highlight ? colors.activeLamp : colors.paddleWhiteCheck

  return <g>
    {/* Animated approval paddle raised cleanly above the judge's head */}
    <motion.g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)})`} style={{ opacity: paddleOpacity }}>
      <motion.g style={{ transform: paddleTransform }}>
        {/* Slim vertical paddle handle stick tucked behind the judge */}
        <line x1="0" y1="22" x2="0" y2="112" stroke={colors.stick} strokeWidth="4.4" strokeLinecap="round"/>
        {/* Rounded isometric paddle card projected onto the (a, c) vertical plane */}
        <g transform={`matrix(1 ${slope} 0 1 0 0)`}>
          {/* Extruded right thickness */}
          <rect x="-20" y="-26" width="46" height="50" rx="10" fill={side} stroke={colors.outline} strokeWidth="1.9"/>
          {/* Main front paddle face */}
          <rect x="-26" y="-24" width="46" height="50" rx="10" fill={bg} stroke={colors.outline} strokeWidth="1.9"/>
          {/* Checkmark glyph */}
          <path d="M-13 1L-4 10L12-9" fill="none" stroke={check} strokeWidth="5.8" strokeLinecap="round" strokeLinejoin="round"/>
        </g>
      </motion.g>
    </motion.g>
    {/* Judge rounded figure (torso dome + spherical head) drawn in front of stick */}
    <g transform={`translate(${jx.toFixed(2)} ${jy.toFixed(2)})`} stroke={colors.outline} strokeWidth="2" strokeLinejoin="round">
      <path fill={`url(#${gradId})`}
        d="M-30-16C-30-60-18-84 0-84C18-84 30-60 30-16A30 15 0 0 1-30-16Z"/>
      <circle cx="0" cy="-104" r="22" fill={`url(#${gradId})`}/>
    </g>
  </g>
}

function DeskBadge({ a, start, progress, colors }: {
  a: number, start: number, progress: MotionValue<number>, colors: Palette
}) {
  const [bx, by] = proj(a, -40, 32)
  const lit = useTransform(progress, p => {
    const val = paddleRaise(p, start)
    return val > .45 ? 1 : 0
  })

  return <g transform={`translate(${bx.toFixed(2)} ${by.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
    <rect x="-22" y="-11" width="44" height="22" rx="6" fill={colors.plateBg} stroke={colors.outline} strokeWidth="1.2"/>
    <rect x="-12" y="-2.5" width="24" height="5" rx="2.5" fill={colors.plateLine}/>
    <motion.rect x="-12" y="-2.5" width="24" height="5" rx="2.5" fill={colors.activeLamp} style={{ opacity: lit }}/>
  </g>
}

const judges: { a: number, start: number, highlight?: boolean }[] = [
  { a: -66, start: .14 },
  { a: 0, start: .28 },
  { a: 66, start: .42, highlight: true }
]

const cycleDuration = 4800

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.85 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type EvaluationProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function Evaluation({ theme = 'system', paused = false, style, ...props }: EvaluationProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused
  const uid = useId().replace(/:/g, '')
  const gradId = `eval-fig-${uid}`

  // Initial frame catches all 3 judges proudly holding their checkmark paddles high
  const progress = useMotionValue(.64)
  const hovering = useMotionValue(0)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric evaluation panel of three judges raising approval paddles"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
        <stop offset="0%" stopColor={colors.figureHi}/>
        <stop offset="60%" stopColor={colors.figureMid}/>
        <stop offset="100%" stopColor={colors.figureShade}/>
      </radialGradient>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="evaluation-art" transform="translate(330 390)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Subtle contact shadow under desk */}
      <path fill={colors.shadow} opacity=".08"
        d={boxFace(-110, -44, 0, 112, -44, 0, 114, 14, 0, -110, 14, 0)}/>
      {/* Three judges and their sequentially raised approval paddles */}
      {judges.map(j =>
        <JudgeAndPaddle key={j.a} a={j.a} start={j.start} highlight={j.highlight}
          progress={progress} colors={colors} gradId={gradId}/>
      )}
      {/* Foreground judges' desk bench */}
      <RoundedBox aC={0} bC={-16} ha={106} hb={24} c0={0} c1={62} r={12}
        top={colors.deskTop} left={colors.deskLeft} right={colors.deskRight}
        outline={colors.outline} strokeWidth={2.05}/>
      {/* Three front desk nameplate / approval indicator badges */}
      {judges.map(j =>
        <DeskBadge key={`b-${j.a}`} a={j.a} start={j.start} progress={progress} colors={colors}/>
      )}
    </motion.g>
  </svg>
}
