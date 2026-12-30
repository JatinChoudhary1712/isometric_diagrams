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
  docTop: '#ffffff',
  docSide: '#e4e8ee',
  docLine: '#adb5c0',
  docSlot: '#6d7580',
  docFetched: '#3b424c',
  docFetchedLine: '#e8ecf2',
  bodyTop: '#ffffff',
  bodyLeft: '#f3f5f8',
  bodyRight: '#dde1e7',
  earTop: '#cfd5dd',
  earLeft: '#b9c1cb',
  earRight: '#a2aab6',
  visor: '#cfd5dd',
  eye: '#363c46',
  nose: '#363c46',
  pawTop: '#bfc7d1',
  pawSide: '#aeb6c1',
  tailStem: '#565d67',
  tailBall: '#363c46',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  docTop: '#3e4249',
  docSide: '#272b30',
  docLine: '#848c98',
  docSlot: '#8e96a2',
  docFetched: '#1d2127',
  docFetchedLine: '#e4e8ee',
  bodyTop: '#454a52',
  bodyLeft: '#353a41',
  bodyRight: '#262a30',
  earTop: '#565d67',
  earLeft: '#404650',
  earRight: '#2d323a',
  visor: '#2b3038',
  eye: '#edf0f4',
  nose: '#171a1f',
  pawTop: '#505660',
  pawSide: '#333840',
  tailStem: '#a8a8a8',
  tailBall: '#232830',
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

function FloorDoc({ aC, bC, isTarget, progress, colors }: {
  aC: number, bC: number, isTarget?: boolean, progress: MotionValue<number>, colors: Palette
}) {
  const ha = 28
  const hb = 22
  const [cx, cy] = proj(aC, bC, 5)
  const isFetched = useTransform(progress, p => (isTarget && p >= .30 && p <= .82 ? 1 : 0))
  const isPresent = useTransform(progress, p => (isTarget && p >= .30 && p <= .82 ? 0 : 1))
  const highlight = useTransform(progress, p => (isTarget && p > .08 && p < .36 ? 1 : 0))

  const dashedPath =
    `M${pt(aC - ha + 7, bC - hb, 1)}L${pt(aC + ha - 7, bC - hb, 1)}
     Q${pt(aC + ha, bC - hb, 1)} ${pt(aC + ha, bC - hb + 7, 1)}
     L${pt(aC + ha, bC + hb - 7, 1)}Q${pt(aC + ha, bC + hb, 1)} ${pt(aC + ha - 7, bC + hb, 1)}
     L${pt(aC - ha + 7, bC + hb, 1)}Q${pt(aC - ha, bC + hb, 1)} ${pt(aC - ha, bC + hb - 7, 1)}
     L${pt(aC - ha, bC - hb + 7, 1)}Q${pt(aC - ha, bC - hb, 1)} ${pt(aC - ha + 7, bC - hb, 1)}Z`

  return <g>
    {/* Dashed empty placeholder with green selection border while the dog holds the matched doc */}
    {isTarget && <motion.path d={dashedPath} fill={colors.activeLamp} fillOpacity=".1" stroke={colors.lamp} strokeWidth="2.4"
      strokeDasharray="6 5" strokeLinecap="round" style={{ opacity: isFetched }}/>}
    <motion.g style={{ opacity: isPresent }}>
      <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={0} c1={5} r={7}
        top={colors.docTop} left={colors.docSide} right={colors.docSide}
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

function LegAndPaw({ a, b, colors, legTransform }: {
  a: number, b: number, colors: Palette, legTransform: MotionValue<string>
}) {
  return <motion.g style={{ transform: legTransform }}>
    {/* Rounded paw extending slightly forward toward -b */}
    <RoundedBox aC={a} bC={b - 5} ha={11} hb={14} c0={0} c1={13} r={7}
      top={colors.pawTop} left={colors.pawSide} right={colors.pawSide} outline={colors.outline} strokeWidth={1.6}/>
    {/* Cylindrical leg column */}
    <RoundedBox aC={a} bC={b} ha={9} hb={9} c0={12} c1={42} r={5}
      top={colors.bodyTop} left={colors.bodyLeft} right={colors.bodyRight} outline={colors.outline} strokeWidth={1.6}/>
  </motion.g>
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

// Front-and-back isometric walk along the b-axis:
// 0.00–0.24: step forward (+22 -> -26), 0.24–0.38: pause & pick up,
// 0.38–0.64: walk back (-26 -> +22) with doc, 0.64–1.00: hold, drop & reset
function dogWalkState(p: number) {
  if (p < .24) {
    const t = p / .24
    return { db: 22 - 48 * easeInOut(t), env: Math.sin(t * Math.PI), phase: t * Math.PI * 4 }
  }
  if (p < .38) return { db: -26, env: 0, phase: 0 }
  if (p < .64) {
    const t = (p - .38) / .26
    return { db: -26 + 48 * easeInOut(t), env: Math.sin(t * Math.PI), phase: -t * Math.PI * 4 }
  }
  return { db: 22, env: 0, phase: 0 }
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
  if (p > .24 && p < .36) return 8 * Math.sin(((p - .24) / .12) * Math.PI)
  if (p > .76 && p < .88) return 7 * Math.sin(((p - .76) / .12) * Math.PI)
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
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing the dog proudly holding the dark retrieved document like frame 3
  const progress = useMotionValue(.56)
  const hovering = useMotionValue(0)

  // Tail wags happily, speeding up when matched/holding the document
  const tailTransform = useTransform(progress, p => {
    const excited = p > .20 && p < .82
    const freq = excited ? 12 : 4
    const amp = excited ? 24 : 11
    return `rotate(${(Math.sin(p * Math.PI * freq) * amp + 18).toFixed(1)}deg)`
  })
  const tailGlow = useTransform(progress, p => (p > .18 && p < .82 ? 1 : 0))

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
    if (p < .30 || p > .82) return 0
    if (p < .36) return easeInOut((p - .30) / .06)
    if (p > .76) return Math.max(0, 1 - (p - .76) / .06)
    return 1
  })
  const [tailX, tailY] = proj(-20, 58, 78)
  const [faceX, faceY] = proj(-20, -64, 105)
  const [noseX, noseY] = proj(-20, -82, 81)
  const [docX, docY] = proj(-20, -76, 52)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric retrieval robot dog fetching a matching document card"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="retrieval-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Three document cards lined along the front-right edge */}
      <FloorDoc aC={64} bC={-68} progress={progress} colors={colors}/>
      <FloorDoc aC={64} bC={0} isTarget progress={progress} colors={colors}/>
      <FloorDoc aC={64} bC={68} progress={progress} colors={colors}/>
      {/* Directional retrieval path connecting the selected document slot to the robot dog's mouth */}
      <motion.g fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: heldDocOpacity }}>
        <path d={`M${pt(34, 0, 2)}Q${pt(-2, -10, 2)} ${pt(-16, -54, 2)}`}
          stroke={colors.lamp} strokeWidth="2.8" strokeDasharray="5 5"/>
        <path d={`M${pt(-23, -44, 2)}L${pt(-16, -56, 2)}L${pt(-6, -46, 2)}`}
          stroke={colors.activeLamp} strokeWidth="3"/>
      </motion.g>
      {/* Robot dog walking smoothly forward and back along the isometric axis */}
      <motion.g style={{ transform: dogTransform }}>
        {/* Soft shadow beneath the robot dog */}
        <path fill={colors.shadow} opacity=".07"
          d={boxFace(-54, -40, 0, 14, -40, 0, 16, 60, 0, -54, 60, 0)}/>
        {/* Back legs & front-left leg */}
        <LegAndPaw a={-38} b={46} colors={colors} legTransform={legPairBTransform}/>
        <LegAndPaw a={-2} b={46} colors={colors} legTransform={legPairATransform}/>
        <LegAndPaw a={-38} b={-22} colors={colors} legTransform={legPairATransform}/>
        {/* Torso + wagging tail with subtle trot bounce */}
        <motion.g style={{ transform: bodyBounceTransform }}>
          {/* Wagging antenna tail */}
          <g transform={`translate(${tailX.toFixed(2)} ${tailY.toFixed(2)})`}>
            <motion.g style={{ transform: tailTransform, transformOrigin: '0px 0px' }}>
              <line x1="0" y1="0" x2="12" y2="-40" stroke={colors.tailStem} strokeWidth="4.2" strokeLinecap="round"/>
              <circle cx="12" cy="-40" r="9.5" fill={colors.tailBall} stroke={colors.outline} strokeWidth="1.5"/>
              <motion.circle cx="12" cy="-40" r="5" fill={colors.activeLamp} style={{ opacity: tailGlow }}/>
            </motion.g>
          </g>
          {/* Dog rectangular rounded torso */}
          <RoundedBox aC={-20} bC={12} ha={26} hb={48} c0={38} c1={82} r={12}
            top={colors.bodyTop} left={colors.bodyLeft} right={colors.bodyRight} outline={colors.outline} strokeWidth={1.95}/>
        </motion.g>
        {/* Front-right leg */}
        <LegAndPaw a={-2} b={-22} colors={colors} legTransform={legPairBTransform}/>
        {/* Head, floppy ears, snout & fetched dark document card */}
        <motion.g style={{ transform: bodyBounceTransform }}>
          <motion.g style={{ transform: headTransform }}>
            {/* Back floppy ear */}
            <RoundedBox aC={-52} bC={-42} ha={6} hb={14} c0={64} c1={110} r={5}
              top={colors.earTop} left={colors.earLeft} right={colors.earRight} outline={colors.outline} strokeWidth={1.65}/>
            {/* Head */}
            <RoundedBox aC={-20} bC={-42} ha={28} hb={22} c0={68} c1={122} r={11}
              top={colors.bodyTop} left={colors.bodyLeft} right={colors.bodyRight} outline={colors.outline} strokeWidth={1.95}/>
            {/* Eye visor band & eyes clearly visible above the snout */}
            <g transform={`translate(${faceX.toFixed(2)} ${faceY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
              <rect x="-24" y="-8" width="48" height="15" rx="5.5" fill={colors.visor}/>
              <ellipse cx="-10" cy="-.5" rx="3.8" ry="5.2" fill={colors.eye}/>
              <ellipse cx="10" cy="-.5" rx="3.8" ry="5.2" fill={colors.eye}/>
              <motion.ellipse cx="-10" cy="-.5" rx="2" ry="2.6" fill={colors.activeLamp} style={{ opacity: tailGlow }}/>
              <motion.ellipse cx="10" cy="-.5" rx="2" ry="2.6" fill={colors.activeLamp} style={{ opacity: tailGlow }}/>
            </g>
            {/* Front floppy ear */}
            <RoundedBox aC={12} bC={-42} ha={6} hb={14} c0={64} c1={110} r={5}
              top={colors.earTop} left={colors.earLeft} right={colors.earRight} outline={colors.outline} strokeWidth={1.65}/>
            {/* Retrieved dark document card gripped cleanly beneath snout */}
            <motion.g transform={`translate(${docX.toFixed(2)} ${docY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}
              style={{ opacity: heldDocOpacity }}>
              <rect x="-22" y="-22" width="44" height="54" rx="5" fill={colors.docFetched} stroke={colors.outline} strokeWidth="1.6"/>
              <rect x="-15" y="-12" width="22" height="4.5" rx="2.2" fill={colors.activeLamp}/>
              <rect x="-15" y="-1" width="30" height="4.5" rx="2.2" fill={colors.docFetchedLine}/>
              <rect x="-15" y="10" width="24" height="4.5" rx="2.2" fill={colors.docFetchedLine} opacity=".82"/>
            </motion.g>
            {/* Protruding snout + cute dark nose */}
            <RoundedBox aC={-20} bC={-70} ha={16} hb={12} c0={70} c1={90} r={7}
              top={colors.bodyTop} left={colors.bodyLeft} right={colors.bodyRight} outline={colors.outline} strokeWidth={1.8}/>
            <g transform={`translate(${noseX.toFixed(2)} ${noseY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
              <rect x="-6" y="-4" width="12" height="7" rx="3.5" fill={colors.nose}/>
            </g>
          </motion.g>
        </motion.g>
      </motion.g>
    </motion.g>
  </svg>
}
