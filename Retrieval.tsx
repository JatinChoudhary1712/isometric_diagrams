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
  docTopStops: ['#ffffff', '#f1f4f8'],
  docSide: '#dfe4eb',
  docLine: '#adb5c0',
  docSlot: '#6d7580',
  docFetchedStops: ['#454e5a', '#303640'],
  docFetchedLine: '#e8ecf2',
  bodyTopStops: ['#ffffff', '#eff2f7'],
  bodyLeftStops: ['#f8f9fc', '#e7ebf2'],
  bodyRightStops: ['#e3e7ee', '#ced5df'],
  bevelLight: '#ffffff',
  earTopStops: ['#d6dce4', '#c5cdd7'],
  earLeftStops: ['#c2cad4', '#b0b9c5'],
  earRightStops: ['#acb5c1', '#97a1ae'],
  visor: '#cbd2dc',
  visorBorder: '#8d96a4',
  eye: '#343b44',
  nose: '#343b44',
  pawTop: '#c5cdd7',
  pawSide: '#adb6c2',
  tailStem: '#565d67',
  tailBall: '#363c46',
  lamp: '#00e65c',
  activeLamp: '#5aff8f',
  lampCore: '#e8fff0'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  docTopStops: ['#484d57', '#383d45'],
  docSide: '#252930',
  docLine: '#848c98',
  docSlot: '#8e96a2',
  docFetchedStops: ['#262c34', '#171b21'],
  docFetchedLine: '#e4e8ee',
  bodyTopStops: ['#505662', '#3f4550'],
  bodyLeftStops: ['#3e434d', '#30353d'],
  bodyRightStops: ['#2d323a', '#20242a'],
  bevelLight: '#737c8c',
  earTopStops: ['#606875', '#4f5662'],
  earLeftStops: ['#484f5a', '#393f48'],
  earRightStops: ['#343942', '#262b32'],
  visor: '#252a32',
  visorBorder: '#646d7a',
  eye: '#edf0f4',
  nose: '#171a1f',
  pawTop: '#565d68',
  pawSide: '#333840',
  tailStem: '#a8a8a8',
  tailBall: '#232830',
  lamp: '#00ff66',
  activeLamp: '#78ffab',
  lampCore: '#eafff2'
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

function FloorDoc({ aC, bC, isTarget, progress, colors, docTopGradId, glowFilterId, isDark }: {
  aC: number, bC: number, isTarget?: boolean, progress: MotionValue<number>,
  colors: Palette, docTopGradId: string, glowFilterId: string, isDark: boolean
}) {
  const ha = 28
  const hb = 22
  const [cx, cy] = proj(aC, bC, 5)
  const isFetched = useTransform(progress, p => (isTarget && p >= .22 && p <= .90 ? 1 : 0))
  const isPresent = useTransform(progress, p => (isTarget && p >= .22 && p <= .90 ? 0 : 1))
  const highlight = useTransform(progress, p => (isTarget && p > .04 && p < .26 ? 1 : 0))

  const dashedPath =
    `M${pt(aC - ha + 7, bC - hb, 1)}L${pt(aC + ha - 7, bC - hb, 1)}
     Q${pt(aC + ha, bC - hb, 1)} ${pt(aC + ha, bC - hb + 7, 1)}
     L${pt(aC + ha, bC + hb - 7, 1)}Q${pt(aC + ha, bC + hb, 1)} ${pt(aC + ha - 7, bC + hb, 1)}
     L${pt(aC - ha + 7, bC + hb, 1)}Q${pt(aC - ha, bC + hb, 1)} ${pt(aC - ha, bC + hb - 7, 1)}
     L${pt(aC - ha, bC - hb + 7, 1)}Q${pt(aC - ha, bC - hb, 1)} ${pt(aC - ha + 7, bC - hb, 1)}Z`

  return <g>
    {/* Dashed empty placeholder with green selection border while the dog holds the matched doc */}
    {isTarget && <motion.g style={{ opacity: isFetched }}>
      <path d={dashedPath} fill="none" stroke={colors.lamp} strokeWidth="4.2"
        strokeDasharray="6 5" strokeLinecap="round" opacity={isDark ? '.55' : '.42'} filter={`url(#${glowFilterId})`}/>
      <path d={dashedPath} fill={colors.activeLamp} fillOpacity=".1" stroke={colors.lamp} strokeWidth="2.4"
        strokeDasharray="6 5" strokeLinecap="round"/>
    </motion.g>}
    <motion.g style={{ opacity: isPresent }}>
      {/* Soft contact shadow beneath each document card */}
      <path fill={colors.shadow} opacity={isDark ? '.28' : '.08'}
        d={boxFace(aC - ha - 2, bC - hb - 2, 0, aC + ha + 3, bC - hb - 2, 0, aC + ha + 3, bC + hb + 2, 0, aC - ha - 2, bC + hb + 2, 0)}/>
      <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={0} c1={5} r={7}
        top={`url(#${docTopGradId})`} left={colors.docSide} right={colors.docSide}
        outline={colors.outline} strokeWidth={1.55}/>
      {isTarget && <motion.path d={dashedPath} fill="none" stroke={colors.activeLamp} strokeWidth="2.2"
        style={{ opacity: highlight }}/>}
      <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) matrix(1 ${slope} 1 ${-slope} 0 0)`}>
        <rect x="-18" y="-12" width="28" height="4.4" rx="2.2" fill={colors.docLine}/>
        {isTarget && <motion.rect x="-18" y="-12" width="28" height="4.4" rx="2.2" fill={colors.activeLamp} style={{ opacity: highlight }}/>}
        <rect x="-18" y="-2" width="34" height="4.4" rx="2.2" fill={colors.docLine}/>
        <rect x="-18" y="8" width="24" height="4.4" rx="2.2" fill={colors.docLine}/>
      </g>
    </motion.g>
  </g>
}

function LegAndPaw({ a, b, colors, bodyTopGradId, bodyLeftGradId, bodyRightGradId, legTransform }: {
  a: number, b: number, colors: Palette,
  bodyTopGradId: string, bodyLeftGradId: string, bodyRightGradId: string,
  legTransform: MotionValue<string>
}) {
  return <motion.g style={{ transform: legTransform }}>
    {/* Rounded paw extending slightly forward toward -b */}
    <RoundedBox aC={a} bC={b - 5} ha={11} hb={14} c0={0} c1={13} r={7}
      top={colors.pawTop} left={colors.pawSide} right={colors.pawSide} outline={colors.outline} strokeWidth={1.6}/>
    {/* Cylindrical leg column */}
    <RoundedBox aC={a} bC={b} ha={9} hb={9} c0={12} c1={42} r={5}
      top={`url(#${bodyTopGradId})`} left={`url(#${bodyLeftGradId})`} right={`url(#${bodyRightGradId})`}
      outline={colors.outline} strokeWidth={1.6}/>
  </motion.g>
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

// Front-and-back isometric walk along the b-axis:
// 0.00–0.28: stand at back (+20) & pick up the matched card,
// 0.28–0.54: walk forward (+20 -> -26) carrying the card,
// 0.54–0.68: hold proudly at front (-26),
// 0.68–0.92: walk back (-26 -> +20) and return card
function dogWalkState(p: number) {
  if (p < .28) return { db: 20, env: 0, phase: 0 }
  if (p < .54) {
    const t = (p - .28) / .26
    return { db: 20 - 46 * easeInOut(t), env: Math.sin(t * Math.PI), phase: t * Math.PI * 4 }
  }
  if (p < .68) return { db: -26, env: 0, phase: 0 }
  if (p < .92) {
    const t = (p - .68) / .24
    return { db: -26 + 46 * easeInOut(t), env: Math.sin(t * Math.PI), phase: -t * Math.PI * 4 }
  }
  return { db: 20, env: 0, phase: 0 }
}

function legStrideTransform(p: number, phaseOffset: number) {
  const { env, phase } = dogWalkState(p)
  if (env <= 0.001) return 'matrix(1, 0, 0, 1, 0, 0)'
  const strideB = Math.sin(phase + phaseOffset) * 6.5 * env
  const liftC = Math.max(0, -Math.cos(phase + phaseOffset)) * 4.2 * env
  const tx = strideB
  const ty = -strideB * slope - liftC
  return `matrix(1, 0, 0, 1, ${tx.toFixed(2)}, ${ty.toFixed(2)})`
}

// Subtle head nod when picking up / returning the retrieved document
function headDip(p: number) {
  if (p > .14 && p < .28) return 9 * Math.sin(((p - .14) / .14) * Math.PI)
  if (p > .84 && p < .96) return 7 * Math.sin(((p - .84) / .12) * Math.PI)
  return 0
}

const cycleDuration = 5000

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type RetrievalProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function Retrieval({ theme = 'system', paused = false, style, ...props }: RetrievalProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const isDark = colors === dark
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing the dog proudly holding the dark retrieved document like frame 3
  const progress = useMotionValue(.56)
  const hovering = useMotionValue(0)

  // Tail wags happily around its exact pinned base (0, 0) using a pure rotation matrix (zero sideways drift)
  const tailTransform = useTransform(progress, p => {
    const excited = p > .20 && p < .86
    const freq = excited ? 12 : 4
    const amp = excited ? 18 : 9
    const rad = ((Math.sin(p * Math.PI * freq) * amp + 14) * Math.PI) / 180
    const cos = Math.cos(rad)
    const sin = Math.sin(rad)
    return `matrix(${cos.toFixed(4)}, ${sin.toFixed(4)}, ${(-sin).toFixed(4)}, ${cos.toFixed(4)}, 0, 0)`
  })
  const tailGlow = useTransform(progress, p => (p > .18 && p < .88 ? 1 : 0))

  const dogTransform = useTransform(progress, p => {
    const { db } = dogWalkState(p)
    return `matrix(1, 0, 0, 1, ${db.toFixed(2)}, ${(-db * slope).toFixed(2)})`
  })
  const bodyBounceTransform = useTransform(progress, p => {
    const { env, phase } = dogWalkState(p)
    const bounce = Math.abs(Math.sin(phase)) * 2.5 * env
    return `matrix(1, 0, 0, 1, 0, ${(-bounce).toFixed(2)})`
  })
  const legPairATransform = useTransform(progress, p => legStrideTransform(p, 0))
  const legPairBTransform = useTransform(progress, p => legStrideTransform(p, Math.PI))
  const headTransform = useTransform(progress, p => `matrix(1, 0, 0, 1, 0, ${headDip(p).toFixed(2)})`)
  const heldDocOpacity = useTransform(progress, p => {
    if (p < .22 || p > .90) return 0
    if (p < .28) return easeInOut((p - .22) / .06)
    if (p > .84) return Math.max(0, 1 - (p - .84) / .06)
    return 1
  })
  const [tailX, tailY] = proj(-20, 56, 75)
  const [faceX, faceY] = proj(-20, -64, 105)
  const [noseX, noseY] = proj(-20, -82, 81)
  const [docX, docY] = proj(-20, -76, 52)

  const bodyTopGradId = `ret-body-top-${uid}`
  const bodyLeftGradId = `ret-body-left-${uid}`
  const bodyRightGradId = `ret-body-right-${uid}`
  const earTopGradId = `ret-ear-top-${uid}`
  const earLeftGradId = `ret-ear-left-${uid}`
  const earRightGradId = `ret-ear-right-${uid}`
  const docTopGradId = `ret-doc-top-${uid}`
  const fetchedGradId = `ret-fetched-${uid}`
  const glowFilterId = `ret-glow-${uid}`

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric retrieval robot dog fetching a matching document card"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={bodyTopGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyTopStops[0]}/>
        <stop offset="100%" stopColor={colors.bodyTopStops[1]}/>
      </linearGradient>
      <linearGradient id={bodyLeftGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.bodyLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={bodyRightGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyRightStops[0]}/>
        <stop offset="100%" stopColor={colors.bodyRightStops[1]}/>
      </linearGradient>
      <linearGradient id={earTopGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.earTopStops[0]}/>
        <stop offset="100%" stopColor={colors.earTopStops[1]}/>
      </linearGradient>
      <linearGradient id={earLeftGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.earLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.earLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={earRightGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.earRightStops[0]}/>
        <stop offset="100%" stopColor={colors.earRightStops[1]}/>
      </linearGradient>
      <linearGradient id={docTopGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.docTopStops[0]}/>
        <stop offset="100%" stopColor={colors.docTopStops[1]}/>
      </linearGradient>
      <linearGradient id={fetchedGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.docFetchedStops[0]}/>
        <stop offset="100%" stopColor={colors.docFetchedStops[1]}/>
      </linearGradient>
      <filter id={glowFilterId} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="3.2"/>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="retrieval-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Three document cards lined along the front-right edge */}
      <FloorDoc aC={64} bC={-68} progress={progress} colors={colors} docTopGradId={docTopGradId} glowFilterId={glowFilterId} isDark={isDark}/>
      <FloorDoc aC={64} bC={0} isTarget progress={progress} colors={colors} docTopGradId={docTopGradId} glowFilterId={glowFilterId} isDark={isDark}/>
      <FloorDoc aC={64} bC={68} progress={progress} colors={colors} docTopGradId={docTopGradId} glowFilterId={glowFilterId} isDark={isDark}/>
      {/* Directional retrieval path connecting the selected document slot to the robot dog's mouth */}
      <motion.g fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: heldDocOpacity }}>
        <path d={`M${pt(34, 0, 2)}Q${pt(-2, -10, 2)} ${pt(-16, -54, 2)}`}
          stroke={colors.lamp} strokeWidth="5" strokeDasharray="5 5" opacity={isDark ? '.45' : '.32'} filter={`url(#${glowFilterId})`}/>
        <path d={`M${pt(34, 0, 2)}Q${pt(-2, -10, 2)} ${pt(-16, -54, 2)}`}
          stroke={colors.lamp} strokeWidth="2.8" strokeDasharray="5 5"/>
        <path d={`M${pt(-23, -44, 2)}L${pt(-16, -56, 2)}L${pt(-6, -46, 2)}`}
          stroke={colors.activeLamp} strokeWidth="3"/>
      </motion.g>
      {/* Robot dog walking smoothly forward and back along the isometric axis */}
      <motion.g style={{ transform: dogTransform }}>
        {/* Multi-layered soft ambient + grounded contact shadow beneath the robot dog */}
        <path fill={colors.shadow} opacity={isDark ? '.22' : '.06'}
          d={boxFace(-58, -44, 0, 18, -44, 0, 20, 64, 0, -58, 64, 0)}/>
        <path fill={colors.shadow} opacity={isDark ? '.30' : '.10'}
          d={boxFace(-50, -34, 0, 10, -34, 0, 12, 54, 0, -50, 54, 0)}/>
        {/* Back legs & front-left leg */}
        <LegAndPaw a={-38} b={46} colors={colors} bodyTopGradId={bodyTopGradId} bodyLeftGradId={bodyLeftGradId} bodyRightGradId={bodyRightGradId} legTransform={legPairBTransform}/>
        <LegAndPaw a={-2} b={46} colors={colors} bodyTopGradId={bodyTopGradId} bodyLeftGradId={bodyLeftGradId} bodyRightGradId={bodyRightGradId} legTransform={legPairATransform}/>
        <LegAndPaw a={-38} b={-22} colors={colors} bodyTopGradId={bodyTopGradId} bodyLeftGradId={bodyLeftGradId} bodyRightGradId={bodyRightGradId} legTransform={legPairATransform}/>
        {/* Torso + wagging tail with subtle trot bounce */}
        <motion.g style={{ transform: bodyBounceTransform }}>
          {/* Wagging antenna tail pinned cleanly to the dog's rump */}
          <g transform={`translate(${tailX.toFixed(2)} ${tailY.toFixed(2)})`}>
            <motion.g style={{ transform: tailTransform }}>
              <line x1="0" y1="0" x2="10" y2="-38" stroke={colors.tailStem} strokeWidth="4.2" strokeLinecap="round"/>
              <circle cx="10" cy="-38" r="9.5" fill={colors.tailBall} stroke={colors.outline} strokeWidth="1.5"/>
              <motion.g style={{ opacity: tailGlow }}>
                <circle cx="10" cy="-38" r="8.5" fill={colors.lamp} opacity={isDark ? '.78' : '.62'} filter={`url(#${glowFilterId})`}/>
                <circle cx="10" cy="-38" r="5.2" fill={colors.activeLamp}/>
                <circle cx="8.8" cy="-39.2" r="2" fill={colors.lampCore} opacity=".9"/>
              </motion.g>
              <circle cx="7" cy="-41" r="1.6" fill={colors.bevelLight} opacity=".55"/>
            </motion.g>
          </g>
          {/* Dog rectangular rounded torso */}
          <RoundedBox aC={-20} bC={12} ha={26} hb={48} c0={38} c1={82} r={12}
            top={`url(#${bodyTopGradId})`} left={`url(#${bodyLeftGradId})`} right={`url(#${bodyRightGradId})`}
            outline={colors.outline} strokeWidth={1.95}/>
          {/* Subtle top-edge specular rim on torso */}
          <path d={`M${pt(-34, -35, 82)}L${pt(-6, -35, 82)}`} fill="none"
            stroke={colors.bevelLight} strokeWidth="1.25" strokeLinecap="round" opacity={isDark ? '.42' : '.88'}/>
        </motion.g>
        {/* Front-right leg */}
        <LegAndPaw a={-2} b={-22} colors={colors} bodyTopGradId={bodyTopGradId} bodyLeftGradId={bodyLeftGradId} bodyRightGradId={bodyRightGradId} legTransform={legPairBTransform}/>
        {/* Head, floppy ears, snout & fetched dark document card */}
        <motion.g style={{ transform: bodyBounceTransform }}>
          <motion.g style={{ transform: headTransform }}>
            {/* Back floppy ear */}
            <RoundedBox aC={-52} bC={-42} ha={6} hb={14} c0={64} c1={110} r={5}
              top={`url(#${earTopGradId})`} left={`url(#${earLeftGradId})`} right={`url(#${earRightGradId})`}
              outline={colors.outline} strokeWidth={1.65}/>
            {/* Head */}
            <RoundedBox aC={-20} bC={-42} ha={28} hb={22} c0={68} c1={122} r={11}
              top={`url(#${bodyTopGradId})`} left={`url(#${bodyLeftGradId})`} right={`url(#${bodyRightGradId})`}
              outline={colors.outline} strokeWidth={1.95}/>
            {/* Subtle top-front specular rim on head */}
            <path d={`M${pt(-38, -63, 122)}L${pt(-2, -63, 122)}`} fill="none"
              stroke={colors.bevelLight} strokeWidth="1.3" strokeLinecap="round" opacity={isDark ? '.45' : '.9'}/>
            {/* Recessed eye visor band & glowing active eyes clearly visible above the snout */}
            <g transform={`translate(${faceX.toFixed(2)} ${faceY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
              <rect x="-24" y="-8" width="48" height="15" rx="5.5" fill={colors.visor} stroke={colors.visorBorder} strokeWidth="1.1"/>
              {/* Subtle glass sheen across visor */}
              <path d="M-19-5.5H19" stroke={colors.bevelLight} strokeWidth="1.1" strokeLinecap="round" opacity={isDark ? '.28' : '.6'}/>
              <ellipse cx="-10" cy="-.5" rx="3.8" ry="5.2" fill={colors.eye}/>
              <ellipse cx="10" cy="-.5" rx="3.8" ry="5.2" fill={colors.eye}/>
              <motion.g style={{ opacity: tailGlow }}>
                <ellipse cx="-10" cy="-.5" rx="5" ry="6.2" fill={colors.lamp} opacity={isDark ? '.78' : '.62'} filter={`url(#${glowFilterId})`}/>
                <ellipse cx="10" cy="-.5" rx="5" ry="6.2" fill={colors.lamp} opacity={isDark ? '.78' : '.62'} filter={`url(#${glowFilterId})`}/>
                <ellipse cx="-10" cy="-.5" rx="2.4" ry="3.2" fill={colors.activeLamp}/>
                <ellipse cx="10" cy="-.5" rx="2.4" ry="3.2" fill={colors.activeLamp}/>
                <circle cx="-10.6" cy="-1.5" r="1" fill={colors.lampCore} opacity=".9"/>
                <circle cx="9.4" cy="-1.5" r="1" fill={colors.lampCore} opacity=".9"/>
              </motion.g>
            </g>
            {/* Front floppy ear */}
            <RoundedBox aC={12} bC={-42} ha={6} hb={14} c0={64} c1={110} r={5}
              top={`url(#${earTopGradId})`} left={`url(#${earLeftGradId})`} right={`url(#${earRightGradId})`}
              outline={colors.outline} strokeWidth={1.65}/>
            {/* Retrieved dark document card gripped cleanly beneath snout */}
            <motion.g transform={`translate(${docX.toFixed(2)} ${docY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}
              style={{ opacity: heldDocOpacity }}>
              <rect x="-22" y="-22" width="44" height="54" rx="5" fill={`url(#${fetchedGradId})`} stroke={colors.outline} strokeWidth="1.6"/>
              <rect x="-20" y="-20" width="40" height="50" rx="3.8" fill="none" stroke={colors.bevelLight} strokeWidth="1" opacity=".18"/>
              <rect x="-15" y="-12" width="22" height="4.5" rx="2.2" fill={colors.lamp}
                opacity={isDark ? '.75' : '.6'} filter={`url(#${glowFilterId})`}/>
              <rect x="-15" y="-12" width="22" height="4.5" rx="2.2" fill={colors.activeLamp}/>
              <rect x="-15" y="-1" width="30" height="4.5" rx="2.2" fill={colors.docFetchedLine}/>
              <rect x="-15" y="10" width="24" height="4.5" rx="2.2" fill={colors.docFetchedLine} opacity=".82"/>
            </motion.g>
            {/* Protruding snout + cute dark nose with specular dot */}
            <RoundedBox aC={-20} bC={-70} ha={16} hb={12} c0={70} c1={90} r={7}
              top={`url(#${bodyTopGradId})`} left={`url(#${bodyLeftGradId})`} right={`url(#${bodyRightGradId})`}
              outline={colors.outline} strokeWidth={1.8}/>
            <g transform={`translate(${noseX.toFixed(2)} ${noseY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
              <rect x="-6" y="-4" width="12" height="7" rx="3.5" fill={colors.nose}/>
              <ellipse cx="-2.2" cy="-2" rx="2" ry=".9" fill={colors.bevelLight} opacity=".45"/>
            </g>
          </motion.g>
        </motion.g>
      </motion.g>
    </motion.g>
  </svg>
}
