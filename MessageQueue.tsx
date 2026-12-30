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
  beltTopGrad: ['#f3f6fa', '#e2e8f0'],
  beltTop: '#edf1f5',
  beltTrack: '#d4dbe4',
  beltLeft: '#e6ebf1',
  beltRight: '#d5dce5',
  roller: '#9aa3b0',
  rollerHub: '#e8edf3',
  machineTopGrad: ['#ffffff', '#eef2f6'],
  machineLeftGrad: ['#f7f9fb', '#e8edf3'],
  machineTop: '#ffffff',
  machineLeft: '#f3f5f8',
  machineRight: '#dfe4eb',
  ventSlot: '#9aa3b0',
  tunnelBg: '#b8c0cc',
  tunnelDeep: '#9aa3b2',
  tunnelFloor: '#adb6c4',
  envTopGrad: ['#ffffff', '#eef2f6'],
  envTop: '#ffffff',
  envLeft: '#f2f4f7',
  envRight: '#dce1e8',
  envFlap: '#7a8391',
  darkTopGrad: ['#525c6b', '#3a424d'],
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
  baseTop: ['#383838', '#2b2b2b'],
  pinstripe: '#606060',
  highlight: '#ffffff',
  shadow: '#000',
  outline: '#a8a8a8',
  beltTopGrad: ['#444a54', '#333840'],
  beltTop: '#3c4149',
  beltTrack: '#2d323a',
  beltLeft: '#2f333a',
  beltRight: '#24282e',
  roller: '#7a8391',
  rollerHub: '#3a404a',
  machineTopGrad: ['#525964', '#3e444d'],
  machineLeftGrad: ['#404650', '#30353d'],
  machineTop: '#484e57',
  machineLeft: '#373c44',
  machineRight: '#282c33',
  ventSlot: '#8c95a3',
  tunnelBg: '#1e2229',
  tunnelDeep: '#13161b',
  tunnelFloor: '#181c22',
  envTopGrad: ['#565d68', '#424852'],
  envTop: '#4c525c',
  envLeft: '#3c414a',
  envRight: '#2d3138',
  envFlap: '#a2abb8',
  darkTopGrad: ['#2f353f', '#1d2228'],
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

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

function bell(p: number, start: number, peak: number, end: number) {
  if (p <= start || p >= end) return 0
  if (p < peak) return easeInOut((p - start) / (peak - start))
  return 1 - easeInOut((p - peak) / (end - peak))
}

type QueueFills = {
  envTop: string
  darkTop: string
  rimLight: string
  rimDark: string
}

function EnvelopeShape({ isDark, colors, fills }: { isDark?: boolean, colors: Palette, fills: QueueFills }) {
  const aC = 0
  const bC = 0
  const ha = 34
  const hb = 20
  const c0 = 24
  const c1 = 46
  const flap = isDark ? colors.darkFlap : colors.envFlap
  return <g>
    <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={c0} c1={c1} r={4.5}
      top={isDark ? fills.darkTop : fills.envTop}
      left={isDark ? colors.darkLeft : colors.envLeft}
      right={isDark ? colors.darkRight : colors.envRight}
      outline={isDark ? colors.darkOutline : colors.outline}
      strokeWidth={1.8}
      rimHighlight={isDark ? fills.rimDark : fills.rimLight}/>
    {/* Crisp envelope V-flap + lower corner creases */}
    <path d={`M${pt(aC - ha + 3.5, bC + hb - 2.2, c1)}L${pt(aC, bC - 2.5, c1)}L${pt(aC + ha - 3.5, bC + hb - 2.2, c1)}`}
      fill="none" stroke={flap} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={`M${pt(aC - ha + 5.5, bC - hb + 3.2, c1)}L${pt(aC - 9, bC + 1.2, c1)}M${pt(aC + ha - 5.5, bC - hb + 3.2, c1)}L${pt(aC + 9, bC + 1.2, c1)}`}
      fill="none" stroke={flap} strokeWidth="1.55" strokeLinecap="round" opacity=".55"/>
  </g>
}

function AnimatedEnvelope({ bPos, lift, opacity, darkMix, colors, fills }: {
  bPos: MotionValue<number>,
  lift?: MotionValue<number>,
  opacity?: MotionValue<number>,
  darkMix?: MotionValue<number> | number,
  colors: Palette,
  fills: QueueFills
}) {
  const zero = useMotionValue(0)
  const activeLift = lift ?? zero
  const slideTransform = useTransform(bPos, b => `matrix(1, 0, 0, 1, ${b.toFixed(2)}, ${(-b * slope).toFixed(2)})`)
  const liftTransform = useTransform(activeLift, c => `matrix(1, 0, 0, 1, 0, ${(-c).toFixed(2)})`)

  return <motion.g style={{ transform: slideTransform, opacity }}>
    <motion.g style={{ transform: liftTransform }}>
      {darkMix === 1
        ? <EnvelopeShape isDark colors={colors} fills={fills}/>
        : darkMix === 0 || darkMix === undefined
          ? <EnvelopeShape colors={colors} fills={fills}/>
          : <>
              <EnvelopeShape colors={colors} fills={fills}/>
              <motion.g style={{ opacity: darkMix }}>
                <EnvelopeShape isDark colors={colors} fills={fills}/>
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
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const isDarkTheme = theme === 'system' ? prefersDark : theme === 'dark'
  const colors = isDarkTheme ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start at a crisp frame showing 3 envelopes on the belt with the dark one advancing into the tunnel
  const progress = useMotionValue(.16)
  const hovering = useMotionValue(0)

  // Conveyor belt advance (0.14–0.70): shifts every envelope forward by +46 along +b
  const shift = useTransform(progress, p => {
    if (p < .14) return 0
    if (p > .70) return 46
    return 46 * easeInOut((p - .14) / .56)
  })

  // Animated conveyor belt slats moving in sync with the envelopes
  const treadTransform = useTransform(shift, s => {
    const mod = s % 23
    return `matrix(1, 0, 0, 1, ${mod.toFixed(2)}, ${(-mod * slope).toFixed(2)})`
  })

  // Slot 0: Dark envelope gliding cleanly into the consumer tunnel (+8 -> +54)
  const b0 = useTransform(shift, s => 8 + s)
  const op0 = useTransform(progress, p => {
    if (p < .50) return 1
    if (p > .72) return 0
    return 1 - easeInOut((p - .50) / .22)
  })

  // Slot 1: Middle envelope advancing to front (-38 -> +8) and transitioning to charcoal
  const b1 = useTransform(shift, s => -38 + s)
  const dark1 = useTransform(progress, p => {
    if (p < .54) return 0
    if (p > .88) return 1
    return easeInOut((p - .54) / .34)
  })

  // Slot 2: Tail envelope advancing to middle (-84 -> -38)
  const b2 = useTransform(shift, s => -84 + s)

  // Slot 3: New white envelope dropping cleanly onto the tail slot (-84) from above
  const b3 = useMotionValue(-84)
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

  // Machine housing dimensions: aC=0, bC=72, ha=58 (a: -58..58), hb=36 (b: 36..108), c: 0..152
  const mA0 = -58, mA1 = 58, mB0 = 36, mB1 = 108, mC0 = 0, mC1 = 152, mR = 12
  const mQ = mR / 4, mH = mR / 2

  // Generous tunnel arch on front-left wall (b = 36): a in [-44, 44], c in [24, 92]
  const tA0 = -44, tA1 = 44, tC0 = 24, tC1 = 92, tR = 10
  const tunnelArchOpen =
    `M${pt(tA0, mB0, tC0)}L${pt(tA0, mB0, tC1 - tR)}Q${pt(tA0, mB0, tC1)} ${pt(tA0 + tR, mB0, tC1)}
     L${pt(tA1 - tR, mB0, tC1)}Q${pt(tA1, mB0, tC1)} ${pt(tA1, mB0, tC1 - tR)}
     L${pt(tA1, mB0, tC0)}`
  const tunnelArchClosed = `${tunnelArchOpen}Z`

  // Foreground occlusion mask: ONLY the upper arch lintel + right-front pillar (NO bottom sill!),
  // so envelopes glide smoothly underneath the arch with zero white bar cutting across them.
  const frontMaskPath =
    `M${pt(mA0 + mQ, mB0 + mQ, mC1)}
     Q${pt(mA0 + mH, mB0, mC1)} ${pt(mA0 + mR, mB0, mC1)}
     L${pt(mA1 - mR, mB0, mC1)}
     Q${pt(mA1 - mH, mB0, mC1)} ${pt(mA1 - mQ, mB0 + mQ, mC1)}
     L${pt(mA1 - mQ, mB0 + mQ, mC0)}
     Q${pt(mA1 - mH, mB0, mC0)} ${pt(mA1 - mR, mB0, mC0)}
     L${pt(tA1, mB0, mC0)}
     L${pt(tA1, mB0, tC1 - tR)}
     Q${pt(tA1, mB0, tC1)} ${pt(tA1 - tR, mB0, tC1)}
     L${pt(tA0 + tR, mB0, tC1)}
     Q${pt(tA0, mB0, tC1)} ${pt(tA0, mB0, tC1 - tR)}
     L${pt(mA0 + mQ, mB0 + mQ, tC1 - tR)}Z`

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

  const rightOuterContour =
    `M${pt(tA1, mB0, mC0)}L${pt(mA1 - mR, mB0, mC0)}
     Q${pt(mA1 - mH, mB0, mC0)} ${pt(mA1 - mQ, mB0 + mQ, mC0)}
     Q${pt(mA1, mB0 + mH, mC0)} ${pt(mA1, mB0 + mR, mC0)}
     L${pt(mA1, mB1 - mR, mC0)}Q${pt(mA1, mB1 - mH, mC0)} ${pt(mA1 - mQ, mB1 - mQ, mC0)}
     L${pt(mA1 - mQ, mB1 - mQ, mC1)}`

  const beltClipId = `mq-belt-${uid}`
  const baseTopId = `mq-btop-${uid}`
  const beltTopId = `mq-bttop-${uid}`
  const machTopId = `mq-mtop-${uid}`
  const machLeftId = `mq-mleft-${uid}`
  const envTopId = `mq-etop-${uid}`
  const darkTopId = `mq-dtop-${uid}`
  const shadowFilterId = `mq-shd-${uid}`
  const glowFilterId = `mq-glow-${uid}`
  const rimLight = isDarkTheme ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)'
  const rimDark = 'rgba(255,255,255,0.20)'
  const fills: QueueFills = {
    envTop: `url(#${envTopId})`,
    darkTop: `url(#${darkTopId})`,
    rimLight,
    rimDark
  }
  const topHighlightPath =
    `M${pt(mA0 + mR, mB0, mC1 - .8)}L${pt(mA1 - mR, mB0, mC1 - .8)}Q${pt(mA1, mB0, mC1 - .8)} ${pt(mA1, mB0 + mR, mC1 - .8)}
     L${pt(mA1, mB1 - mR, mC1 - .8)}`
  const [ledX, ledY] = proj(32, mB0, 121)
  const [barX0, barY0] = proj(-40, mB0, 123)
  const [barX1, barY1] = proj(-10, mB0, 123)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric message queue conveyor feeding envelopes into a processor"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <clipPath id={beltClipId}>
        <path d={boxFace(-40, -108, 24, 40, -108, 24, 40, 36, 24, -40, 36, 24)}/>
      </clipPath>
      <linearGradient id={baseTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTop[0]}/>
        <stop offset="100%" stopColor={colors.baseTop[1]}/>
      </linearGradient>
      <linearGradient id={beltTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.beltTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.beltTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={machTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.machineTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.machineTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={machLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.machineLeftGrad[0]}/>
        <stop offset="100%" stopColor={colors.machineLeftGrad[1]}/>
      </linearGradient>
      <linearGradient id={envTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.envTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.envTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={darkTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.darkTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.darkTopGrad[1]}/>
      </linearGradient>
      <filter id={shadowFilterId} x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur stdDeviation="4.5"/>
      </filter>
      <filter id={glowFilterId} x="-45%" y="-45%" width="190%" height="190%">
        <feGaussianBlur stdDeviation="3.4" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="message-queue-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} topFill={`url(#${baseTopId})`}
        pinstripe={colors.pinstripe} highlight={colors.highlight} isDark={isDarkTheme}/>

      {/* Soft blurred contact shadow beneath conveyor and machine */}
      <g filter={`url(#${shadowFilterId})`} opacity={isDarkTheme ? '.26' : '.10'}>
        <path fill={colors.shadow}
          d={boxFace(-48, -115, -1, 48, -115, -1, 48, 38, -1, -48, 38, -1)}/>
        <path fill={colors.shadow}
          d={boxFace(-63, 34, -1, 64, 34, -1, 64, 113, -1, -63, 113, -1)}/>
      </g>

      {/* Layer 1: Full consumer cabinet base (gives exact de Casteljau corners on the left side) */}
      <RoundedBox aC={0} bC={72} ha={58} hb={36} c0={0} c1={152} r={12}
        top={`url(#${machTopId})`} left={`url(#${machLeftId})`} right={colors.machineRight}
        outline={colors.outline} strokeWidth={2}/>

      {/* Recessed 3D tunnel interior (back wall + deep left inner wall + recessed floor) */}
      <path d={tunnelArchClosed} fill={colors.tunnelBg}/>
      <path d={boxFace(tA0, mB0, tC0, tA0, mB0 + 28, tC0, tA0, mB0 + 28, tC1 - 4, tA0, mB0, tC1 - 4)}
        fill={colors.tunnelDeep}/>
      <path d={boxFace(tA0, mB0, tC0, tA1, mB0, tC0, tA1, mB0 + 28, tC0, tA0, mB0 + 28, tC0)}
        fill={colors.tunnelFloor}/>

      {/* Layer 2: Conveyor belt body + moving belt treads + machined side rollers */}
      <RoundedBox aC={0} bC={-36} ha={42} hb={74} c0={0} c1={24} r={5.5}
        top={`url(#${beltTopId})`} left={colors.beltLeft} right={colors.beltRight}
        outline={colors.outline} strokeWidth={1.9} rimHighlight={rimLight}/>
      {/* Subtle moving conveyor treads clipped to the belt top */}
      <g clipPath={`url(#${beltClipId})`}>
        <motion.g style={{ transform: treadTransform }}>
          {[-115, -92, -69, -46, -23, 0, 23, 46].map(b => (
            <line key={b} x1={proj(-37, b, 24)[0]} y1={proj(-37, b, 24)[1]}
              x2={proj(37, b, 24)[0]} y2={proj(37, b, 24)[1]}
              stroke={colors.beltTrack} strokeWidth="2.5" strokeLinecap="round"/>
          ))}
        </motion.g>
      </g>
      {/* 5 circular roller wheels with inner hubs along the front-right conveyor wall */}
      {[-92, -65, -38, -11, 16].map(b => {
        const [rx, ry] = proj(42, b, 11)
        return <g key={b}>
          <ellipse cx={rx} cy={ry} rx="5.6" ry="6.7"
            transform={`rotate(24 ${rx.toFixed(1)} ${ry.toFixed(1)})`}
            fill={colors.roller} stroke={colors.outline} strokeWidth="1.3"/>
          <ellipse cx={rx} cy={ry} rx="2.1" ry="2.5"
            transform={`rotate(24 ${rx.toFixed(1)} ${ry.toFixed(1)})`}
            fill={colors.rollerHub}/>
        </g>
      })}

      {/* Layer 3: FIFO Envelopes sorted back-to-front (largest b first) */}
      <AnimatedEnvelope bPos={b0} opacity={op0} darkMix={1} colors={colors} fills={fills}/>
      <AnimatedEnvelope bPos={b1} darkMix={dark1} colors={colors} fills={fills}/>
      <AnimatedEnvelope bPos={b2} darkMix={0} colors={colors} fills={fills}/>
      <AnimatedEnvelope bPos={b3} lift={lift3} opacity={op3} darkMix={0} colors={colors} fills={fills}/>

      {/* Layer 4: Foreground arch lintel + right pillar + right wall + top face (clean 3D occlusion, NO bottom sill!) */}
      <g stroke={colors.outline} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path fill={`url(#${machLeftId})`} stroke="none" d={frontMaskPath}/>
        <path fill={colors.machineRight} stroke="none" d={rightWallPath}/>
        <path fill="none" d={rightOuterContour}/>
        <path fill="none" d={tunnelArchOpen} strokeWidth="1.85"/>
        <path fill={`url(#${machTopId})`} d={topFacePath}/>
        <path fill="none" stroke={rimLight} strokeWidth="1.1" d={topHighlightPath}/>
      </g>

      {/* Top vent panel with 6 cooling louvers */}
      <g stroke={colors.outline} strokeWidth="1.45" strokeLinejoin="round" strokeLinecap="round">
        <path fill={`url(#${beltTopId})`}
          d={`M${pt(-35, 52, mC1)}L${pt(35, 52, mC1)}Q${pt(43, 52, mC1)} ${pt(43, 60, mC1)}
              L${pt(43, 84, mC1)}Q${pt(43, 92, mC1)} ${pt(35, 92, mC1)}
              L${pt(-35, 92, mC1)}Q${pt(-43, 92, mC1)} ${pt(-43, 84, mC1)}
              L${pt(-43, 60, mC1)}Q${pt(-43, 52, mC1)} ${pt(-35, 52, mC1)}Z`}/>
        {[-30, -18, -6, 6, 18, 30].map(a => (
          <line key={a} x1={proj(a, 58, mC1)[0]} y1={proj(a, 58, mC1)[1]}
            x2={proj(a, 86, mC1)[0]} y2={proj(a, 86, mC1)[1]}
            stroke={colors.ventSlot} strokeWidth="2.6"/>
        ))}
      </g>

      {/* Front-left faceplate nameplate bar & glowing neon green processing LED */}
      <line x1={barX0} y1={barY0} x2={barX1} y2={barY1}
        stroke={colors.ventSlot} strokeWidth="4.6" strokeLinecap="round"/>
      <motion.line x1={barX0} y1={barY0} x2={barX1} y2={barY1}
        stroke={colors.lamp} strokeWidth="4.6" strokeLinecap="round"
        filter={`url(#${glowFilterId})`} style={{ opacity: ledGlow }}/>
      <circle cx={ledX} cy={ledY} r="5.2" fill={colors.ledIdle} stroke={colors.outline} strokeWidth="1.25"/>
      <motion.circle cx={ledX} cy={ledY} r="8.8" fill={colors.lamp} fillOpacity=".35" style={{ opacity: ledGlow }}/>
      <motion.circle cx={ledX} cy={ledY} r="5.2" fill={colors.activeLamp}
        filter={`url(#${glowFilterId})`} style={{ opacity: ledGlow }}/>
    </motion.g>
  </svg>
}
