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
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#343B44'],
  baseTop: ['#ffffff', '#eef1f6'],
  pinstripe: '#c9ced6',
  highlight: '#ffffff',
  shadow: '#2b323b',
  outline: '#343B44',
  deckTop: ['#ffffff', '#eef2f6'],
  deckLeft: '#f3f5f8',
  deckRight: '#dce1e8',
  keyWell: '#e3e8ef',
  keyCap: '#ffffff',
  keyStroke: '#8d96a4',
  trackpad: '#edf1f6',
  bezelFront: ['#f9fafc', '#eaedf2'],
  bezelTop: '#ffffff',
  bezelSide: ['#dfe4eb', '#c8d0da'],
  screenBg: ['#f4f6fa', '#e8edf4'],
  screenBar: '#e2e7ef',
  gutterDot: '#a0a9b6',
  codeIdle: '#9ca5b3',
  codeStrong: '#343B44',
  robotFront: ['#ffffff', '#edf1f6'],
  robotSide: ['#dce1e8', '#c6ced8'],
  visorBg: ['#dfe5ee', '#cdd5e0'],
  eyeFill: '#343B44',
  armMetal: '#cfd6e0',
  armDark: '#343B44',
  headTop: '#4c5563',
  headLeft: '#343B44',
  headRight: '#272d35',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#c4cbd6'],
  baseTop: ['#383838', '#2b2b2b'],
  pinstripe: '#606060',
  highlight: '#ffffff',
  shadow: '#000',
  outline: '#c4cbd6',
  deckTop: ['#444a54', '#343942'],
  deckLeft: '#31363e',
  deckRight: '#24282e',
  keyWell: '#23272e',
  keyCap: '#3b414b',
  keyStroke: '#727b88',
  trackpad: '#2d323a',
  bezelFront: ['#40454e', '#30343c'],
  bezelTop: '#4c525c',
  bezelSide: ['#2a2e36', '#1e2127'],
  screenBg: ['#20252d', '#161a20'],
  screenBar: '#282e38',
  gutterDot: '#636c7a',
  codeIdle: '#6f7887',
  codeStrong: '#dce2eb',
  robotFront: ['#484e58', '#363b44'],
  robotSide: ['#2e333b', '#21252b'],
  visorBg: ['#232830', '#181c22'],
  eyeFill: '#e6ebf2',
  armMetal: '#6d7684',
  armDark: '#232830',
  headTop: '#545d6b',
  headLeft: '#343B44',
  headRight: '#20252c',
  lamp: '#00ff66',
  activeLamp: '#66ff99'
}

type Palette = typeof light

function BasePlate({ width, height, corner, palette, topFill, pinstripe, highlight, isDark }: {
  width: number, height: number, corner: number, palette: string[], topFill: string,
  pinstripe: string, highlight: string, isDark: boolean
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

  return <g stroke={outline} strokeWidth="2.2" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={topFill ?? top} d={topPath}/>
    <path transform="scale(.986)" fill="none" stroke={highlight} strokeOpacity={isDark ? '.08' : '.72'} strokeWidth="1.2" d={topPath}/>
    <path transform="scale(.945)" fill="none" stroke={pinstripe} strokeWidth="1.5" d={topPath}/>
  </g>
}

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 2.05, rimHighlight }: {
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

// Helper for exact circular-arc extruded rounded rect in the (a, c) isometric plane
function extrudedRoundedPanel(hw: number, hh: number, r: number, depthB: number) {
  const ox = depthB
  const oy = -depthB * 2 * slope
  const vLen = Math.hypot(ox, oy)
  const nx = -oy / vLen
  const ny = ox / vLen
  const tlX = -hw + r - nx * r
  const tlY = -hh + r - ny * r
  const brX = hw - r + nx * r
  const brY = hh - r + ny * r
  const trX = hw - r + nx * r
  const trY = -hh + r - ny * r

  const shell =
    `M${tlX.toFixed(2)} ${tlY.toFixed(2)}` +
    `L${(tlX + ox).toFixed(2)} ${(tlY + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(-hw + r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `L${(hw - r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(hw + ox).toFixed(2)} ${(-hh + r + oy).toFixed(2)}` +
    `L${(hw + ox).toFixed(2)} ${(hh - r + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(brX + ox).toFixed(2)} ${(brY + oy).toFixed(2)}` +
    `L${brX.toFixed(2)} ${brY.toFixed(2)}` +
    `L${(-hw + r).toFixed(2)} ${hh}Z`

  const topHighlight =
    `M${tlX.toFixed(2)} ${tlY.toFixed(2)}` +
    `L${(tlX + ox).toFixed(2)} ${(tlY + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(-hw + r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `L${(hw - r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(trX + ox).toFixed(2)} ${(trY + oy).toFixed(2)}` +
    `L${trX.toFixed(2)} ${trY.toFixed(2)}` +
    `A${r} ${r} 0 0 0 ${hw - r} ${-hh}` +
    `L${-hw + r} ${-hh}` +
    `A${r} ${r} 0 0 0 ${tlX.toFixed(2)} ${tlY.toFixed(2)}Z`

  const bevel = `M${trX.toFixed(2)} ${trY.toFixed(2)}L${(trX + ox).toFixed(2)} ${(trY + oy).toFixed(2)}`
  return { shell, topHighlight, bevel }
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

function ramp(p: number, start: number, end: number) {
  if (p <= start) return 0
  if (p >= end) return 1
  return easeInOut((p - start) / (end - start))
}

// Smooth eye blink pulse centered at `center` with half-width `hw` -> returns scaleY in [0.08, 1]
function blinkScale(p: number, center: number, hw: number) {
  const dist = Math.abs(p - center)
  if (dist >= hw) return 1
  const t = 1 - dist / hw
  const close = t * t * (3 - 2 * t)
  return 1 - .92 * close
}

// Compute active scanner head position (a, c) in world isometric space synced to the 3 autocompleting lines
function scannerTarget(p: number): [number, number, number] {
  // Screen center is at a = -6, c = 74; lines 2, 3, 4 are at screen y = -10, +5, +20 (c = 84, 69, 54)
  // Autocomplete windows:
  // Line 2: p in [0.08, 0.30], screen x: -16 -> +34 (a: -22 -> +28, c: 84)
  // Line 3: p in [0.34, 0.56], screen x: -8  -> +44 (a: -14 -> +38, c: 69)
  // Line 4: p in [0.60, 0.80], screen x: -20 -> +26 (a: -26 -> +20, c: 54)
  if (p < .08) {
    const t = easeInOut(p / .08)
    return [18 + (-22 - 18) * t, 96 + (84 - 96) * t, 0]
  }
  if (p < .30) {
    const t = easeInOut((p - .08) / .22)
    return [-22 + 50 * t, 84, 1]
  }
  if (p < .34) {
    const t = easeInOut((p - .30) / .04)
    return [28 + (-14 - 28) * t, 84 + (69 - 84) * t, .2]
  }
  if (p < .56) {
    const t = easeInOut((p - .34) / .22)
    return [-14 + 52 * t, 69, 1]
  }
  if (p < .60) {
    const t = easeInOut((p - .56) / .04)
    return [38 + (-26 - 38) * t, 69 + (54 - 69) * t, .2]
  }
  if (p < .80) {
    const t = easeInOut((p - .60) / .20)
    return [-26 + 46 * t, 54, 1]
  }
  // Smooth return park at top-right before loop repeats
  const t = easeInOut((p - .80) / .20)
  return [20 + (18 - 20) * t, 54 + (96 - 54) * t, 0]
}

// Animated autocomplete token bar on the laptop screen (supports custom syntax-highlight color)
function AutocompleteToken({ y, x, fullW, start, end, progress, fill, glow, glowFilterId }: {
  y: number, x: number, fullW: number, start: number, end: number,
  progress: MotionValue<number>, fill: string, glow: string, glowFilterId: string
}) {
  const width = useTransform(progress, p => {
    if (p > .92) {
      const fade = 1 - (p - .92) / .08
      return fullW * fade
    }
    return fullW * ramp(p, start, end)
  })
  const opacity = useTransform(progress, p => {
    if (p < start) return 0
    if (p > .92) return Math.max(0, 1 - (p - .92) / .08)
    return 1
  })
  const haloOpacity = useTransform(progress, p => {
    if (p < start || p > .92) return 0
    if (p < end + .06) return .62
    return .22
  })

  return <g>
    <motion.rect x={x} y={y - 3.6} width={width} height="7.2" rx="3.6" fill={glow}
      filter={`url(#${glowFilterId})`} style={{ opacity: haloOpacity }}/>
    <motion.rect x={x} y={y - 2.8} width={width} height="5.6" rx="2.8" fill={fill}
      style={{ opacity }}/>
  </g>
}

const cycleDuration = 5000

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.85 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

// Static isometric keyboard keycap grid on the laptop deck top face (c = 12)
const keyRows = [6, -4, -14, -24]
const keyCols = [-64, -48, -32, -16, 0, 16, 32, 48]

export type CodeAssistantProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function CodeAssistant({ theme = 'system', paused = false, style, ...props }: CodeAssistantProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const isDarkTheme = theme === 'system' ? prefersDark : theme === 'dark'
  const colors = isDarkTheme ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start mid-autocomplete so both blinking robot head and neon green code suggestion shine on frame 1
  const progress = useMotionValue(.46)
  const hovering = useMotionValue(0)

  // Two crisp, visible eye blinks per 5.0s cycle (~2.5s interval)
  const eyeScaleY = useTransform(progress, p => Math.min(blinkScale(p, .22, .048), blinkScale(p, .72, .048)))
  const eyeTransform = useTransform(eyeScaleY, sy => `scale(1, ${sy.toFixed(3)})`)
  const eyeGleamOpacity = useTransform(progress, p => {
    const [, , writing] = scannerTarget(p)
    const sy = Math.min(blinkScale(p, .22, .048), blinkScale(p, .72, .048))
    return writing * sy * .85
  })

  // Articulated robotic arm geometry driven smoothly by scannerTarget(progress)
  const armOuterD = useTransform(progress, p => {
    const [ta, tc] = scannerTarget(p)
    const [sx, sy] = proj(40, 56, 128)
    const [ex, ey] = proj(74, 42, 166)
    const [wx, wy] = proj(Math.max(46, ta + 28), 16, Math.max(96, tc + 28))
    const [hx, hy] = proj(ta, 14, tc + 4)
    return `M${sx.toFixed(1)} ${sy.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}L${wx.toFixed(1)} ${wy.toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}`
  })
  const wristPos = useTransform(progress, p => {
    const [ta, tc] = scannerTarget(p)
    const [wx, wy] = proj(Math.max(46, ta + 28), 16, Math.max(96, tc + 28))
    return `translate(${wx.toFixed(2)}px, ${wy.toFixed(2)}px)`
  })
  const headTransform = useTransform(progress, p => {
    const [ta, tc] = scannerTarget(p)
    const [hx, hy] = proj(ta, 12, tc)
    return `translate(${hx.toFixed(2)}px, ${hy.toFixed(2)}px)`
  })
  const beamOpacity = useTransform(progress, p => scannerTarget(p)[2] * .85)

  // Laptop screen geometry in the (a, c) plane at aC = -6, bFront = 24, cMid = 74
  const [scrCx, scrCy] = proj(-6, 24, 74)
  const scrHw = 76
  const scrHh = 58
  const scrR = 10
  const scrPanel = extrudedRoundedPanel(scrHw, scrHh, scrR, 9)

  // Cute AI robot head geometry in the (a, c) plane at aC = 10, bFront = 56, cMid = 160
  const [robCx, robCy] = proj(10, 56, 160)
  const robHw = 35
  const robHh = 25
  const robR = 15
  const robPanel = extrudedRoundedPanel(robHw, robHh, robR, 20)

  const [elbowX, elbowY] = proj(74, 42, 166)
  const [shldX, shldY] = proj(40, 56, 128)

  const baseTopId = `ca-btop-${uid}`
  const deckTopId = `ca-dtop-${uid}`
  const bezelFrontId = `ca-bfront-${uid}`
  const bezelSideId = `ca-bside-${uid}`
  const screenBgId = `ca-sbg-${uid}`
  const screenClipId = `ca-sclip-${uid}`
  const screenGlossId = `ca-sgloss-${uid}`
  const robotFrontId = `ca-rfront-${uid}`
  const robotSideId = `ca-rside-${uid}`
  const visorBgId = `ca-visor-${uid}`
  const shadowFilterId = `ca-shd-${uid}`
  const glowFilterId = `ca-glow-${uid}`
  const rimLight = isDarkTheme ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)'

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric AI code assistant robot with blinking eyes writing code on a laptop"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTop[0]}/>
        <stop offset="100%" stopColor={colors.baseTop[1]}/>
      </linearGradient>
      <linearGradient id={deckTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.deckTop[0]}/>
        <stop offset="100%" stopColor={colors.deckTop[1]}/>
      </linearGradient>
      <linearGradient id={bezelFrontId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.bezelFront[0]}/>
        <stop offset="100%" stopColor={colors.bezelFront[1]}/>
      </linearGradient>
      <linearGradient id={bezelSideId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.bezelSide[0]}/>
        <stop offset="100%" stopColor={colors.bezelSide[1]}/>
      </linearGradient>
      <linearGradient id={screenBgId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.screenBg[1]}/>
        <stop offset="20%" stopColor={colors.screenBg[0]}/>
        <stop offset="100%" stopColor={colors.screenBg[1]}/>
      </linearGradient>
      <linearGradient id={screenGlossId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.highlight} stopOpacity={isDarkTheme ? '.12' : '.36'}/>
        <stop offset="50%" stopColor={colors.highlight} stopOpacity=".04"/>
        <stop offset="100%" stopColor={colors.highlight} stopOpacity="0"/>
      </linearGradient>
      <linearGradient id={robotFrontId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.robotFront[0]}/>
        <stop offset="100%" stopColor={colors.robotFront[1]}/>
      </linearGradient>
      <linearGradient id={robotSideId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.robotSide[0]}/>
        <stop offset="100%" stopColor={colors.robotSide[1]}/>
      </linearGradient>
      <linearGradient id={visorBgId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.visorBg[1]}/>
        <stop offset="100%" stopColor={colors.visorBg[0]}/>
      </linearGradient>
      <clipPath id={screenClipId}>
        <rect x="-66" y="-48" width="132" height="96" rx="5.5"/>
      </clipPath>
      <filter id={shadowFilterId} x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur stdDeviation="4.5"/>
      </filter>
      <filter id={glowFilterId} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="2.8" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="code-assistant-art" transform="translate(330 388)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} topFill={`url(#${baseTopId})`}
        pinstripe={colors.pinstripe} highlight={colors.highlight} isDark={isDarkTheme}/>

      {/* Soft blurred contact shadow beneath laptop and robot base */}
      <g filter={`url(#${shadowFilterId})`} opacity={isDarkTheme ? '.28' : '.11'}>
        <path fill={colors.shadow}
          d={boxFace(-90, -78, -1, 78, -78, -1, 78, 34, -1, -90, 34, -1)}/>
        <path fill={colors.shadow}
          d={boxFace(-28, 38, -1, 52, 38, -1, 52, 92, -1, -28, 92, -1)}/>
      </g>

      {/* LAYER 1: AI Robot Assistant body & cute blinking head peeking behind the laptop screen */}
      <RoundedBox aC={10} bC={66} ha={32} hb={20} c0={0} c1={134} r={12}
        top={`url(#${robotFrontId})`} left={`url(#${robotFrontId})`} right={colors.robotSide[0]}
        outline={colors.outline} strokeWidth={2.05}/>

      {/* Robot head projected in the (a, c) plane */}
      <g transform={`translate(${robCx.toFixed(2)} ${robCy.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
        {/* Tiny top antenna stem + neon green indicator tip */}
        <line x1="0" y1={-robHh} x2="0" y2={-robHh - 12} stroke={colors.outline} strokeWidth="2.4" strokeLinecap="round"/>
        <motion.circle cx="0" cy={-robHh - 14} r="5.5" fill={colors.lamp}
          filter={`url(#${glowFilterId})`} style={{ opacity: eyeGleamOpacity }}/>
        <circle cx="0" cy={-robHh - 14} r="3.4" fill={colors.activeLamp} stroke={colors.outline} strokeWidth="1.2"/>

        {/* Extruded 3D capsule head shell */}
        <path fill={`url(#${robotSideId})`} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round" d={robPanel.shell}/>
        <path fill={colors.bezelTop} stroke="none" d={robPanel.topHighlight}/>
        <path stroke={colors.outline} strokeWidth="1.2" strokeLinecap="round" opacity=".45" d={robPanel.bevel}/>

        {/* Front face of robot head */}
        <rect x={-robHw} y={-robHh} width={robHw * 2} height={robHh * 2} rx={robR}
          fill={`url(#${robotFrontId})`} stroke={colors.outline} strokeWidth="2.1"/>
        <rect x={-robHw + 2.4} y={-robHh + 2.4} width={robHw * 2 - 4.8} height={robHh * 2 - 4.8} rx={robR - 2}
          fill="none" stroke={colors.highlight} strokeWidth="1" opacity={isDarkTheme ? '.14' : '.65'}/>

        {/* Silver visor band */}
        <rect x="-25" y="-10" width="50" height="20" rx="10"
          fill={`url(#${visorBgId})`} stroke={colors.outline} strokeWidth="1.75"/>
        <path d="M-19-6.5H19" stroke={colors.highlight} strokeWidth="1.6" strokeLinecap="round" opacity={isDarkTheme ? '.2' : '.72'}/>

        {/* Two dark vertical eyes that visibly BLINK smoothly + neon green autocomplete gleam */}
        {[-11, 11].map(ex => (
          <g key={ex} transform={`translate(${ex} 0)`}>
            <motion.g style={{ transform: eyeTransform, transformOrigin: '0px 0px' }}>
              <rect x="-3.6" y="-6.2" width="7.2" height="12.4" rx="3.6" fill={colors.eyeFill}/>
              <motion.circle cx="0" cy="-2" r="2.1" fill={colors.activeLamp}
                filter={`url(#${glowFilterId})`} style={{ opacity: eyeGleamOpacity }}/>
              <circle cx="-1.1" cy="-2.8" r="1.2" fill={colors.highlight} opacity=".75"/>
            </motion.g>
          </g>
        ))}
      </g>

      {/* LAYER 2: Open Isometric Laptop (flat keyboard deck + upright screen) */}
      <RoundedBox aC={-6} bC={-22} ha={78} hb={50} c0={0} c1={12} r={10}
        top={`url(#${deckTopId})`} left={colors.deckLeft} right={colors.deckRight}
        outline={colors.outline} strokeWidth={2.05} rimHighlight={rimLight}/>

      {/* Recessed keyboard well + isometric keycap grid */}
      <path fill={colors.keyWell} stroke={colors.keyStroke} strokeWidth="1.2" strokeLinejoin="round"
        d={boxFace(-72, -32, 12, 60, -32, 12, 60, 16, 12, -72, 16, 12)}/>
      {keyRows.map(b => keyCols.map(a => (
        <path key={`${a}-${b}`} fill={colors.keyCap} stroke={colors.keyStroke} strokeWidth=".9" strokeLinejoin="round"
          d={boxFace(a - 5.5, b - 3.2, 12, a + 5.5, b - 3.2, 12, a + 5.5, b + 3.2, 12, a - 5.5, b + 3.2, 12)}/>
      )))}
      {/* Centered rounded trackpad */}
      <path fill={colors.trackpad} stroke={colors.keyStroke} strokeWidth="1.2" strokeLinejoin="round"
        d={boxFace(-28, -62, 12, 16, -62, 12, 16, -39, 12, -28, -39, 12)}/>

      {/* Laptop screen hinge barrel */}
      <path stroke={colors.outline} strokeWidth="6" strokeLinecap="round"
        d={`M${pt(-54, 25, 14)}L${pt(42, 25, 14)}`}/>
      <path stroke={colors.armMetal} strokeWidth="2.6" strokeLinecap="round"
        d={`M${pt(-54, 25, 14)}L${pt(42, 25, 14)}`}/>

      {/* Upright laptop screen in the (a, c) plane */}
      <g transform={`translate(${scrCx.toFixed(2)} ${scrCy.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
        <path fill={`url(#${bezelSideId})`} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round" d={scrPanel.shell}/>
        <path fill={colors.bezelTop} stroke="none" d={scrPanel.topHighlight}/>
        <path stroke={colors.outline} strokeWidth="1.2" strokeLinecap="round" opacity=".45" d={scrPanel.bevel}/>

        {/* Front screen bezel */}
        <rect x={-scrHw} y={-scrHh} width={scrHw * 2} height={scrHh * 2} rx={scrR}
          fill={`url(#${bezelFrontId})`} stroke={colors.outline} strokeWidth="2.1"/>
        <rect x={-scrHw + 2.2} y={-scrHh + 2.2} width={scrHw * 2 - 4.4} height={scrHh * 2 - 4.4} rx={scrR - 2}
          fill="none" stroke={colors.highlight} strokeWidth="1" opacity={isDarkTheme ? '.14' : '.65'}/>

        {/* Recessed IDE screen */}
        <rect x="-66" y="-48" width="132" height="96" rx="5.5"
          fill={`url(#${screenBgId})`} stroke={colors.outline} strokeWidth="1.6"/>

        <g clipPath={`url(#${screenClipId})`}>
          {/* Compact editor top bar with multi-color window controls */}
          <rect x="-66" y="-48" width="132" height="14" fill={colors.screenBar}/>
          <line x1="-66" y1="-34" x2="66" y2="-34" stroke={colors.outline} strokeWidth="1" opacity=".25"/>
          {[
            { dx: -56, fill: '#ff5f56' },
            { dx: -48, fill: '#ffbd2e' },
            { dx: -40, fill: '#27c93f' }
          ].map(({ dx, fill }) => (
            <circle key={dx} cx={dx} cy="-41" r="2.3" fill={fill}/>
          ))}

          {/* Gutter line dots */}
          {[-25, -10, 5, 20, 35].map(ly => (
            <circle key={ly} cx="-55" cy={ly} r="2.2" fill={colors.gutterDot}/>
          ))}

          {/* Line 1: violet keyword + electric blue identifier */}
          <rect x="-46" y="-27.8" width="32" height="5.6" rx="2.8" fill={isDarkTheme ? '#a78bfa' : '#7c3aed'}/>
          <rect x="-9" y="-27.8" width="44" height="5.6" rx="2.8" fill={isDarkTheme ? '#60a5fa' : '#2563eb'}/>

          {/* Line 2: cyan variable + glowing neon green autocomplete token */}
          <rect x="-38" y="-12.8" width="18" height="5.6" rx="2.8" fill={isDarkTheme ? '#22d3ee' : '#0891b2'}/>
          <AutocompleteToken y={-10} x={-16} fullW={50} start={.08} end={.30}
            progress={progress} fill={colors.activeLamp} glow={colors.lamp} glowFilterId={glowFilterId}/>

          {/* Line 3: amber string + glowing electric sky-blue autocomplete token */}
          <rect x="-38" y="2.2" width="26" height="5.6" rx="2.8" fill={isDarkTheme ? '#fbbf24' : '#f59e0b'}/>
          <AutocompleteToken y={5} x={-8} fullW={52} start={.34} end={.56}
            progress={progress} fill={isDarkTheme ? '#38bdf8' : '#0ea5e9'} glow={isDarkTheme ? '#7dd3fc' : '#38bdf8'} glowFilterId={glowFilterId}/>

          {/* Line 4: rose operator + glowing violet autocomplete token */}
          <rect x="-46" y="17.2" width="22" height="5.6" rx="2.8" fill={isDarkTheme ? '#f472b6' : '#ec4899'}/>
          <AutocompleteToken y={20} x={-20} fullW={46} start={.60} end={.80}
            progress={progress} fill={isDarkTheme ? '#c084fc' : '#8b5cf6'} glow={isDarkTheme ? '#d8b4fe' : '#a78bfa'} glowFilterId={glowFilterId}/>

          {/* Line 5: indigo closing tokens */}
          <rect x="-46" y="32.2" width="24" height="5.6" rx="2.8" fill={isDarkTheme ? '#818cf8' : '#6366f1'}/>
          <rect x="-17" y="32.2" width="20" height="5.6" rx="2.8" fill={isDarkTheme ? '#34d399' : '#10b981'}/>

          {/* Subtle diagonal glass specular reflection */}
          <path d="M-68-50H18L-30 50H-68Z" fill={`url(#${screenGlossId})`}/>
        </g>
      </g>

      {/* LAYER 3: Articulated robotic arm curving over top-right screen edge + charcoal code-writer head */}
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Metallic arm segments (dark crisp outline + brushed metallic core) */}
        <motion.path d={armOuterD} fill="none" stroke={colors.outline} strokeWidth="9.5"/>
        <motion.path d={armOuterD} fill="none" stroke={colors.armMetal} strokeWidth="5.2"/>

        {/* Shoulder & elbow rotary joints */}
        <circle cx={shldX} cy={shldY} r="6.5" fill={colors.armDark} stroke={colors.outline} strokeWidth="1.8"/>
        <circle cx={shldX} cy={shldY} r="2.4" fill={colors.armMetal}/>
        <circle cx={elbowX} cy={elbowY} r="6.8" fill={colors.armDark} stroke={colors.outline} strokeWidth="1.8"/>
        <circle cx={elbowX} cy={elbowY} r="2.5" fill={colors.armMetal}/>

        {/* Dynamic wrist joint */}
        <motion.g style={{ transform: wristPos }}>
          <circle cx="0" cy="0" r="5.5" fill={colors.armDark} stroke={colors.outline} strokeWidth="1.7"/>
          <circle cx="0" cy="0" r="2" fill={colors.armMetal}/>
        </motion.g>

        {/* Compact charcoal (#343B44) 3D code-writer / scanner head gliding over screen */}
        <motion.g style={{ transform: headTransform }}>
          {/* Active neon green write beam dot */}
          <motion.circle cx="-4" cy="7" r="7.5" fill={colors.lamp}
            filter={`url(#${glowFilterId})`} style={{ opacity: beamOpacity }}/>
          <motion.circle cx="-4" cy="7" r="3" fill={colors.activeLamp} style={{ opacity: beamOpacity }}/>
          {/* 3D isometric charcoal scanner block */}
          <g stroke={colors.outline} strokeWidth="1.7">
            <path fill={colors.headLeft} d={boxFace(-9, -6, -6, 9, -6, -6, 9, -6, 8, -9, -6, 8)}/>
            <path fill={colors.headRight} d={boxFace(9, -6, -6, 9, 6, -6, 9, 6, 8, 9, -6, 8)}/>
            <path fill={colors.headTop} d={boxFace(-9, -6, 8, 9, -6, 8, 9, 6, 8, -9, 6, 8)}/>
          </g>
          {/* Tiny neon green status LED on top of scanner head */}
          <motion.circle cx="0" cy="-7" r="2.4" fill={colors.activeLamp}
            filter={`url(#${glowFilterId})`} style={{ opacity: beamOpacity }}/>
        </motion.g>
      </g>
    </motion.g>
  </svg>
}
