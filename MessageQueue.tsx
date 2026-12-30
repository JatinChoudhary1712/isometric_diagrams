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
  beltTop: '#f4f6f9',
  beltLeft: '#e9edf2',
  beltRight: '#d8dee6',
  roller: '#9aa3b0',
  machineTop: '#ffffff',
  machineLeft: '#f3f5f8',
  machineRight: '#dfe4eb',
  ventSlot: '#9aa3b0',
  tunnelBg: '#bcc3ce',
  tunnelInner: '#a7b0bd',
  envTop: '#ffffff',
  envLeft: '#f2f4f7',
  envRight: '#dce1e8',
  envFlap: '#7f8896',
  darkTop: '#454e5a',
  darkLeft: '#343B44',
  darkRight: '#282e36',
  darkOutline: '#22272e',
  darkFlap: '#d6dde6',
  ledIdle: '#9ca5b2',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  beltTop: '#3c4149',
  beltLeft: '#2f333a',
  beltRight: '#24282e',
  roller: '#7a8391',
  machineTop: '#484e57',
  machineLeft: '#373c44',
  machineRight: '#282c33',
  ventSlot: '#8c95a3',
  tunnelBg: '#1c2026',
  tunnelInner: '#15181d',
  envTop: '#4c525c',
  envLeft: '#3c414a',
  envRight: '#2d3138',
  envFlap: '#a2abb8',
  darkTop: '#242930',
  darkLeft: '#1a1e24',
  darkRight: '#13161b',
  darkOutline: '#c2c9d4',
  darkFlap: '#e6ebf2',
  ledIdle: '#6b7380',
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

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

function bell(p: number, start: number, peak: number, end: number) {
  if (p <= start || p >= end) return 0
  if (p < peak) return easeInOut((p - start) / (peak - start))
  return 1 - easeInOut((p - peak) / (end - peak))
}

function EnvelopeShape({ isDark, colors }: { isDark?: boolean, colors: Palette }) {
  const aC = -6
  const bC = 0
  const ha = 27
  const hb = 19
  const c0 = 22
  const c1 = 44
  const flap = isDark ? colors.darkFlap : colors.envFlap
  return <g>
    <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={c0} c1={c1} r={4}
      top={isDark ? colors.darkTop : colors.envTop}
      left={isDark ? colors.darkLeft : colors.envLeft}
      right={isDark ? colors.darkRight : colors.envRight}
      outline={isDark ? colors.darkOutline : colors.outline}
      strokeWidth={1.7}/>
    {/* Envelope top V-flap + subtle lower fold crease */}
    <path d={`M${pt(aC - ha + 3, bC + hb - 2, c1)}L${pt(aC, bC - 2, c1)}L${pt(aC + ha - 3, bC + hb - 2, c1)}`}
      fill="none" stroke={flap} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={`M${pt(aC - ha + 5, bC - hb + 3, c1)}L${pt(aC - 7, bC + 1, c1)}M${pt(aC + ha - 5, bC - hb + 3, c1)}L${pt(aC + 7, bC + 1, c1)}`}
      fill="none" stroke={flap} strokeWidth="1.5" strokeLinecap="round" opacity=".55"/>
  </g>
}

function AnimatedEnvelope({ bPos, lift, opacity, darkMix, colors }: {
  bPos: MotionValue<number>,
  lift?: MotionValue<number>,
  opacity?: MotionValue<number>,
  darkMix?: MotionValue<number> | number,
  colors: Palette
}) {
  const zero = useMotionValue(0)
  const activeLift = lift ?? zero
  const slideTransform = useTransform(bPos, b => `matrix(1, 0, 0, 1, ${b.toFixed(2)}, ${(-b * slope).toFixed(2)})`)
  const liftTransform = useTransform(activeLift, c => `matrix(1, 0, 0, 1, 0, ${(-c).toFixed(2)})`)

  return <motion.g style={{ transform: slideTransform, opacity }}>
    <motion.g style={{ transform: liftTransform }}>
      {darkMix === 1
        ? <EnvelopeShape isDark colors={colors}/>
        : darkMix === 0 || darkMix === undefined
          ? <EnvelopeShape colors={colors}/>
          : <>
              <EnvelopeShape colors={colors}/>
              <motion.g style={{ opacity: darkMix }}>
                <EnvelopeShape isDark colors={colors}/>
              </motion.g>
            </>}
    </motion.g>
  </motion.g>
}

const cycleDuration = 2600

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type MessageQueueProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function MessageQueue({ theme = 'system', paused = false, style, ...props }: MessageQueueProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start at a crisp frame showing 3 envelopes on the belt with the dark one advancing into the tunnel
  const progress = useMotionValue(.08)
  const hovering = useMotionValue(0)

  // Conveyor belt advance (0.14–0.70): shifts every envelope forward by +46 along +b
  const shift = useTransform(progress, p => {
    if (p < .14) return 0
    if (p > .70) return 46
    return 46 * easeInOut((p - .14) / .56)
  })

  // Slot 0: Dark envelope entering the consumer tunnel (+12 -> +58)
  const b0 = useTransform(shift, s => 12 + s)
  const op0 = useTransform(progress, p => {
    if (p < .50) return 1
    if (p > .74) return 0
    return 1 - easeInOut((p - .50) / .24)
  })

  // Slot 1: Middle envelope advancing to front (-34 -> +12) and transitioning to charcoal
  const b1 = useTransform(shift, s => -34 + s)
  const dark1 = useTransform(progress, p => {
    if (p < .54) return 0
    if (p > .88) return 1
    return easeInOut((p - .54) / .34)
  })

  // Slot 2: Tail envelope advancing to middle (-80 -> -34)
  const b2 = useTransform(shift, s => -80 + s)

  // Slot 3: New white envelope dropping cleanly onto the tail slot (-80) from above
  const b3 = useMotionValue(-80)
  const lift3 = useTransform(progress, p => {
    if (p < .44) return 54
    if (p > .86) return 0
    return 54 * (1 - easeInOut((p - .44) / .42))
  })
  const op3 = useTransform(progress, p => {
    if (p < .44) return 0
    if (p > .60) return 1
    return easeInOut((p - .44) / .16)
  })

  // Consumer LED pulses bright neon green as the charcoal envelope is ingested
  const ledGlow = useTransform(progress, p => bell(p, .34, .56, .84))

  // Machine housing dimensions: aC=-6, bC=72, ha=44 (a: -50..38), hb=32 (b: 40..104), c: 0..136
  const mA0 = -50, mA1 = 38, mB0 = 40, mB1 = 104, mC0 = 0, mC1 = 136, mR = 12
  const mQ = mR / 4, mH = mR / 2

  // Tunnel opening on front-left wall (b = 40): a in [-34, 22], c in [22, 82]
  const tA0 = -34, tA1 = 22, tC0 = 22, tC1 = 82, tR = 8
  const tunnelArchPath =
    `M${pt(tA0, mB0, tC0)}L${pt(tA0, mB0, tC1 - tR)}Q${pt(tA0, mB0, tC1)} ${pt(tA0 + tR, mB0, tC1)}
     L${pt(tA1 - tR, mB0, tC1)}Q${pt(tA1, mB0, tC1)} ${pt(tA1, mB0, tC1 - tR)}
     L${pt(tA1, mB0, tC0)}Z`

  // Machine front-left wall outer boundary (b = 40)
  const frontWallOuter =
    `M${pt(mA0 + mQ, mB0 + mQ, mC1)}L${pt(mA0 + mQ, mB0 + mQ, mC0)}
     Q${pt(mA0 + mH, mB0, mC0)} ${pt(mA0 + mR, mB0, mC0)}
     L${pt(mA1 - mR, mB0, mC0)}Q${pt(mA1 - mH, mB0, mC0)} ${pt(mA1 - mQ, mB0 + mQ, mC0)}
     L${pt(mA1 - mQ, mB0 + mQ, mC1)}
     Q${pt(mA1 - mH, mB0, mC1)} ${pt(mA1 - mR, mB0, mC1)}
     L${pt(mA0 + mR, mB0, mC1)}Q${pt(mA0 + mH, mB0, mC1)} ${pt(mA0 + mQ, mB0 + mQ, mC1)}Z`

  const rightWallPath =
    `M${pt(mA1 - mQ, mB0 + mQ, mC1)}L${pt(mA1 - mQ, mB0 + mQ, mC0)}
     Q${pt(mA1, mB0 + mH, mC0)} ${pt(mA1, mB0 + mR, mC0)}
     L${pt(mA1, mB1 - mR, mC0)}Q${pt(mA1, mB1 - mH, mC0)} ${pt(mA1 - mQ, mB1 - mQ, mC0)}
     L${pt(mA1 - mQ, mB1 - mQ, mC1)}
     Q${pt(mA1, mB1 - mH, mC1)} ${pt(mA1, mB1 - mR, mC1)}
     L${pt(mA1, mB0 + mR, mC1)}Q${pt(mA1, mB0 + mH, mC1)} ${pt(mA1 - mQ, mB0 + mQ, mC1)}Z`

  const topFacePath =
    `M${pt(mA0 + mR, mB0, mC1)}L${pt(mA1 - mR, mB0, mC1)}Q${pt(mA1, mB0, mC1)} ${pt(mA1, mB0 + mR, mC1)}
     L${pt(mA1, mB1 - mR, mC1)}Q${pt(mA1, mB1, mC1)} ${pt(mA1 - mR, mB1, mC1)}
     L${pt(mA0 + mR, mB1, mC1)}Q${pt(mA0, mB1, mC1)} ${pt(mA0, mB1 - mR, mC1)}
     L${pt(mA0, mB0 + mR, mC1)}Q${pt(mA0, mB0, mC1)} ${pt(mA0 + mR, mB0, mC1)}Z`

  const outerRimPath =
    `M${pt(mA0 + mQ, mB0 + mQ, mC1)}L${pt(mA0 + mQ, mB0 + mQ, mC0)}
     Q${pt(mA0 + mH, mB0, mC0)} ${pt(mA0 + mR, mB0, mC0)}
     L${pt(mA1 - mR, mB0, mC0)}Q${pt(mA1 - mH, mB0, mC0)} ${pt(mA1 - mQ, mB0 + mQ, mC0)}
     Q${pt(mA1, mB0 + mH, mC0)} ${pt(mA1, mB0 + mR, mC0)}
     L${pt(mA1, mB1 - mR, mC0)}Q${pt(mA1, mB1 - mH, mC0)} ${pt(mA1 - mQ, mB1 - mQ, mC0)}
     L${pt(mA1 - mQ, mB1 - mQ, mC1)}`

  const [ledX, ledY] = proj(18, mB0, 108)
  const [barX0, barY0] = proj(-32, mB0, 110)
  const [barX1, barY1] = proj(-10, mB0, 110)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric message queue conveyor feeding envelopes into a processor"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="message-queue-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Conveyor belt body */}
      <RoundedBox aC={-6} bC={-28} ha={34} hb={72} c0={0} c1={22} r={5}
        top={colors.beltTop} left={colors.beltLeft} right={colors.beltRight}
        outline={colors.outline} strokeWidth={1.85}/>

      {/* 5 circular roller wheels along the front-right conveyor wall (a = 28) */}
      {[-84, -58, -32, -6, 20].map(b => {
        const [rx, ry] = proj(28, b, 10)
        return <ellipse key={b} cx={rx} cy={ry} rx="5.2" ry="6.2"
          transform={`rotate(24 ${rx.toFixed(1)} ${ry.toFixed(1)})`}
          fill={colors.roller} stroke={colors.outline} strokeWidth="1.2"/>
      })}

      {/* Recessed tunnel interior background (behind the entering envelope) */}
      <path d={tunnelArchPath} fill={colors.tunnelBg}/>
      {/* Subtle inner tunnel depth floor */}
      <path d={boxFace(tA0, mB0, tC0, tA1, mB0, tC0, tA1, mB0 + 28, tC0, tA0, mB0 + 28, tC0)}
        fill={colors.tunnelInner}/>

      {/* FIFO Envelopes sorted back-to-front (largest b first) */}
      <AnimatedEnvelope bPos={b0} opacity={op0} darkMix={1} colors={colors}/>
      <AnimatedEnvelope bPos={b1} darkMix={dark1} colors={colors}/>
      <AnimatedEnvelope bPos={b2} darkMix={0} colors={colors}/>
      <AnimatedEnvelope bPos={b3} lift={lift3} opacity={op3} darkMix={0} colors={colors}/>

      {/* Consumer machine housing frame drawn around the tunnel opening for true 3D arch occlusion */}
      <g stroke={colors.outline} strokeWidth="1.95" strokeLinejoin="round" strokeLinecap="round">
        {/* Front-left face with tunnel opening punched out via evenodd */}
        <path fill={colors.machineLeft} stroke="none" fillRule="evenodd" d={`${frontWallOuter} ${tunnelArchPath}`}/>
        {/* Right side wall */}
        <path fill={colors.machineRight} stroke="none" d={rightWallPath}/>
        {/* Outer cabinet contour */}
        <path fill="none" d={outerRimPath}/>
        {/* Crisp tunnel arch rim */}
        <path fill="none" d={tunnelArchPath} strokeWidth="1.75"/>
        {/* Top face */}
        <path fill={colors.machineTop} d={topFacePath}/>
      </g>

      {/* Top vent panel with 6 cooling louvers */}
      <g stroke={colors.outline} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
        <path fill={colors.beltTop}
          d={`M${pt(-26, 56, mC1)}L${pt(14, 56, mC1)}Q${pt(22, 56, mC1)} ${pt(22, 64, mC1)}
              L${pt(22, 80, mC1)}Q${pt(22, 88, mC1)} ${pt(14, 88, mC1)}
              L${pt(-26, 88, mC1)}Q${pt(-34, 88, mC1)} ${pt(-34, 80, mC1)}
              L${pt(-34, 64, mC1)}Q${pt(-34, 56, mC1)} ${pt(-26, 56, mC1)}Z`}/>
        {[-22, -14, -6, 2, 10].map(a => (
          <line key={a} x1={proj(a, 62, mC1)[0]} y1={proj(a, 62, mC1)[1]}
            x2={proj(a, 82, mC1)[0]} y2={proj(a, 82, mC1)[1]}
            stroke={colors.ventSlot} strokeWidth="2.4"/>
        ))}
      </g>

      {/* Front-left faceplate nameplate bar & neon green processing LED */}
      <line x1={barX0} y1={barY0} x2={barX1} y2={barY1}
        stroke={colors.ventSlot} strokeWidth="4.4" strokeLinecap="round"/>
      <circle cx={ledX} cy={ledY} r="4.6" fill={colors.ledIdle} stroke={colors.outline} strokeWidth="1.2"/>
      <motion.circle cx={ledX} cy={ledY} r="7.5" fill={colors.lamp} fillOpacity=".35" style={{ opacity: ledGlow }}/>
      <motion.circle cx={ledX} cy={ledY} r="4.6" fill={colors.activeLamp} style={{ opacity: ledGlow }}/>
    </motion.g>
  </svg>
}
