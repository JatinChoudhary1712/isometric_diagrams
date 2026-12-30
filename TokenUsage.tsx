import { useId, useRef, useState, useSyncExternalStore, type SVGProps } from 'react'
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
  outline: '#4f5762',
  bodyTopGrad: ['#ffffff', '#eef2f7'],
  bodyLeftGrad: ['#f7f9fc', '#e6ebf2'],
  bodyRightGrad: ['#e3e8f0', '#cfd7e2'],
  bodyTop: '#ffffff',
  bodyLeft: '#f1f4f8',
  bodyRight: '#dce2ea',
  darkTop: '#454e5a',
  darkLeft: '#343B44',
  darkRight: '#282e36',
  screenGrad: ['#353c47', '#21262e'],
  screenBg: '#2c323b',
  screenText: '#edf2f7',
  screenMuted: '#9aa5b4',
  trackTopGrad: ['#e8edf4', '#d4dce6'],
  trackTop: '#dfe5ed',
  trackRail: '#b9c2cf',
  roller: '#8e98a6',
  rollerHub: '#e8edf3',
  coinTopGrad: ['#ffffff', '#eaedf3'],
  coinSideGrad: ['#e2e7ef', '#bcc5d2', '#a6b0bf'],
  coinTop: '#ffffff',
  coinSide: '#cfd6e0',
  coinMark: '#555e6b',
  fin: '#7d8794',
  finHighlight: '#cfd6e0',
  cable: '#7a8391',
  callout: '#5a6370',
  arrowIdle: '#d8dfe8',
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
  bodyTopGrad: ['#535a66', '#3f454f'],
  bodyLeftGrad: ['#414752', '#31363e'],
  bodyRightGrad: ['#323740', '#23272e'],
  bodyTop: '#49505a',
  bodyLeft: '#383d46',
  bodyRight: '#292d34',
  darkTop: '#242930',
  darkLeft: '#1a1e24',
  darkRight: '#13161b',
  screenGrad: ['#20252d', '#111419'],
  screenBg: '#16191f',
  screenText: '#eef2f7',
  screenMuted: '#8f9aa9',
  trackTopGrad: ['#3d434d', '#2b3038'],
  trackTop: '#333840',
  trackRail: '#565f6d',
  roller: '#7a8391',
  rollerHub: '#3a404a',
  coinTopGrad: ['#626b7a', '#48505c'],
  coinSideGrad: ['#4b5360', '#353b45', '#272c34'],
  coinTop: '#565e6b',
  coinSide: '#39404a',
  coinMark: '#dde3ec',
  fin: '#8892a0',
  finHighlight: '#aeb7c4',
  cable: '#8b95a3',
  callout: '#b8c1ce',
  arrowIdle: '#454c57',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.65, rimHighlight }: {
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
    {rimHighlight && <path fill="none" stroke={rimHighlight} strokeWidth="1" d={topHighlight}/>}
  </g>
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

function bell(p: number, start: number, peak: number, end: number) {
  if (p <= start || p >= end) return 0
  if (p < peak) return easeInOut((p - start) / (peak - start))
  return 1 - easeInOut((p - peak) / (end - peak))
}

type CoinFills = {
  top: string
  side: string
}

/** Flat circular isometric "T" token coin */
function FlatTokenCoin({ aC, bC, c, rx = 18, thick = 6, colors, coinFills, showT = true }: {
  aC: number, bC: number, c: number, rx?: number, thick?: number, colors: Palette, coinFills: CoinFills, showT?: boolean
}) {
  const [cx, cy] = proj(aC, bC, c)
  const ry = rx * slope
  return <g>
    {/* Coin cylindrical edge with metallic horizontal shading */}
    <path
      d={`M${(cx - rx).toFixed(2)} ${cy.toFixed(2)}V${(cy + thick).toFixed(2)}A${rx} ${ry.toFixed(2)} 0 0 0 ${(cx + rx).toFixed(2)} ${(cy + thick).toFixed(2)}V${cy.toFixed(2)}Z`}
      fill={coinFills.side}
      stroke={colors.outline}
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    {/* Coin top face with directional sheen */}
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={coinFills.top} stroke={colors.outline} strokeWidth="1.35"/>
    <ellipse cx={cx} cy={cy} rx={rx * 0.78} ry={ry * 0.78} fill="none" stroke={colors.coinSide} strokeWidth="1"/>
    {/* Subtle top-left rim catchlight */}
    <path
      d={`M${(cx - rx * 0.74).toFixed(2)} ${(cy - ry * 0.25).toFixed(2)}A${(rx * 0.88).toFixed(2)} ${(ry * 0.88).toFixed(2)} 0 0 1 ${(cx + rx * 0.45).toFixed(2)} ${(cy - ry * 0.72).toFixed(2)}`}
      fill="none" stroke={colors.highlight} strokeOpacity=".55" strokeWidth="1" strokeLinecap="round"
    />
    {/* Isometric "T" emblem */}
    {showT && (
      <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) matrix(1 ${slope} -1 ${slope} 0 0)`}>
        <path d="M-5.5 -4.2 H5.5 M0 -4.2 V5.2" stroke={colors.coinMark} strokeWidth="2.1" strokeLinecap="round"/>
      </g>
    )}
  </g>
}

function SlidingTrackToken({ aStart, aEnd, progress, fadeIn, fadeOut, colors, coinFills }: {
  aStart: number, aEnd: number, progress: MotionValue<number>,
  fadeIn?: boolean, fadeOut?: boolean, colors: Palette, coinFills: CoinFills
}) {
  const transform = useTransform(progress, p => {
    const da = (aEnd - aStart) * p
    return `matrix(1, 0, 0, 1, ${da.toFixed(2)}, ${(da * slope).toFixed(2)})`
  })
  const opacity = useTransform(progress, p => {
    if (fadeIn && p < .18) return easeInOut(p / .18)
    if (fadeOut && p > .56) return Math.max(0, 1 - easeInOut((p - .56) / .24))
    return 1
  })
  return <motion.g style={{ transform, opacity }}>
    <FlatTokenCoin aC={aStart} bC={-6} c={45} rx={16.5} thick={5.5} colors={colors} coinFills={coinFills}/>
  </motion.g>
}

function MeterSegment({ x, y, index, progress, colors, glowFilter }: {
  x: number, y: number, index: number, progress: MotionValue<number>, colors: Palette, glowFilter: string
}) {
  // Progressive left-to-right neon green fill/pulse synced with each consumed token
  const segGlow = useTransform(progress, p => {
    const activeCount = 4 + 4 * bell(p, .42, .68, .98)
    if (index < 4) return 0.72 + 0.28 * bell(p, .42 + index * .03, .62 + index * .03, .92)
    return Math.max(0, Math.min(1, activeCount - index))
  })
  return <g>
    <rect x={x} y={y} width="5.2" height="10" rx="1.6" fill={colors.screenMuted} opacity=".28"/>
    <motion.rect x={x} y={y} width="5.2" height="10" rx="1.6" fill={colors.activeLamp}
      filter={glowFilter} style={{ opacity: segGlow }}/>
  </g>
}

const cycleDuration = 2400

function Clock({ progress, hovering, onScan }: {
  progress: MotionValue<number>, hovering: MotionValue<number>, onScan: () => void
}) {
  const speed = useRef(1)
  const scannedThisCycle = useRef(false)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.65 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    const prev = progress.get()
    const next = (prev + (delta * speed.current) / cycleDuration) % 1
    if (next < prev) scannedThisCycle.current = false
    if (!scannedThisCycle.current && next >= 0.52) {
      scannedThisCycle.current = true
      onScan()
    }
    progress.set(next)
  })
  return null
}

export type TokenUsageProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function TokenUsage({ theme = 'system', paused = false, style, ...props }: TokenUsageProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const isDarkTheme = theme === 'system' ? prefersDark : theme === 'dark'
  const colors = isDarkTheme ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  const progress = useMotionValue(.54)
  const hovering = useMotionValue(0)
  const [tokenCount, setTokenCount] = useState(74620)

  // Step 1: Hopper token stack gently shifts downward by 1 coin step (10px) while top coin fades in
  const hopperDropTransform = useTransform(progress, p => `matrix(1, 0, 0, 1, 0, ${(p * 10).toFixed(2)})`)
  const topCoinOpacity = useTransform(progress, p => (p < .32 ? easeInOut(p / .32) : 1))

  // Step 3: Scanner intake pulse/blink right as a token enters (0.44..0.76)
  const scannerPulse = useTransform(progress, p => bell(p, .44, .58, .78))

  // Step 4: Dual signal arrows between Scanner & AI Processing Unit light up and nudge forward sequentially
  const arrow1Glow = useTransform(progress, p => bell(p, .50, .64, .84))
  const arrow2Glow = useTransform(progress, p => bell(p, .58, .72, .92))
  const arrow1Nudge = useTransform(arrow1Glow, g => `matrix(1, 0, 0, 1, ${(g * 4).toFixed(2)}, ${(-g * 4 * slope).toFixed(2)})`)
  const arrow2Nudge = useTransform(arrow2Glow, g => `matrix(1, 0, 0, 1, ${(g * 4).toFixed(2)}, ${(-g * 4 * slope).toFixed(2)})`)

  // AI Processing Core subtle calm breathing indicator
  const coreBreath = useTransform(progress, p => 0.45 + 0.55 * (0.5 - 0.5 * Math.cos(p * Math.PI * 2)))

  const baseTopId = `tu-btop-${uid}`
  const bodyTopId = `tu-bodytop-${uid}`
  const bodyLeftId = `tu-bodyleft-${uid}`
  const bodyRightId = `tu-bodyright-${uid}`
  const trackTopId = `tu-track-${uid}`
  const screenGradId = `tu-screen-${uid}`
  const coinTopId = `tu-cointop-${uid}`
  const coinSideId = `tu-coinside-${uid}`
  const shadowId = `tu-shd-${uid}`
  const glowId = `tu-glow-${uid}`
  const hopperClipId = `tu-hclip-${uid}`
  const metricsClipId = `tu-mscreen-${uid}`
  const scannerClipId = `tu-sscreen-${uid}`

  const rimHighlight = isDarkTheme ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)'
  const coinFills: CoinFills = {
    top: `url(#${coinTopId})`,
    side: `url(#${coinSideId})`
  }

  const formattedCount = tokenCount.toLocaleString('en-US')

  // Key screen anchor coordinates
  const [metricsScreenX, metricsScreenY] = proj(-36, -92, 30)
  const [scannerReadX, scannerReadY] = proj(50, -26, 32.5)
  const [aiCoreX, aiCoreY] = proj(76, 54, 48)
  const [aiLedX, aiLedY] = proj(100, 14, 18)

  const scannerScreenPath = boxFace(36, -38, 32.5, 64, -38, 32.5, 64, -14, 32.5, 36, -14, 32.5)
  const metricsScreenPath = boxFace(-73, -91, 8, 1, -91, 8, 1, -91, 42, -73, -91, 42)

  return <svg viewBox="0 0 660 611" fill="none" role="img"
    aria-label="Isometric token consumption pipeline from hopper through feed track and scanner to AI processing unit"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTop[0]}/>
        <stop offset="100%" stopColor={colors.baseTop[1]}/>
      </linearGradient>
      <linearGradient id={bodyTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.bodyTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={bodyLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyLeftGrad[0]}/>
        <stop offset="100%" stopColor={colors.bodyLeftGrad[1]}/>
      </linearGradient>
      <linearGradient id={bodyRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyRightGrad[0]}/>
        <stop offset="100%" stopColor={colors.bodyRightGrad[1]}/>
      </linearGradient>
      <linearGradient id={trackTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.trackTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.trackTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={screenGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.screenGrad[0]}/>
        <stop offset="100%" stopColor={colors.screenGrad[1]}/>
      </linearGradient>
      <linearGradient id={coinTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.coinTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.coinTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={coinSideId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.coinSideGrad[0]}/>
        <stop offset="52%" stopColor={colors.coinSideGrad[1]}/>
        <stop offset="100%" stopColor={colors.coinSideGrad[2]}/>
      </linearGradient>
      <filter id={shadowId} x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur stdDeviation="4.5"/>
      </filter>
      <filter id={glowId} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="3.1" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
      {/* Clips hopper coin stack neatly above the discharge chute base */}
      <clipPath id={hopperClipId}>
        <rect x="-150" y="-230" width="120" height="205"/>
      </clipPath>
      <clipPath id={scannerClipId}>
        <path d={scannerScreenPath}/>
      </clipPath>
      <clipPath id={metricsClipId}>
        <path d={metricsScreenPath}/>
      </clipPath>
    </defs>
    {running && <Clock progress={progress} hovering={hovering} onScan={() => setTokenCount(c => c + 1)}/>}
    <motion.g className="token-usage-art" transform="translate(330 398)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>

      {/* Rounded isometric base platform */}
      <BasePlate width={286} height={26} corner={26} palette={colors.base} topFill={`url(#${baseTopId})`}
        pinstripe={colors.pinstripe} highlight={colors.highlight} isDark={isDarkTheme}/>

      {/* Floor wiring connecting Metrics Panel <-> Consumption Scanner <-> AI Processing Unit */}
      <g fill="none" stroke={colors.cable} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {/* Metrics to Scanner */}
        <path d={`M${pt(6, -86, 2)}L${pt(26, -74, 2)}L${pt(48, -58, 2)}L${pt(48, -42, 2)}`}/>
        {/* Scanner to AI Unit */}
        <path d={`M${pt(62, -26, 2)}Q${pt(88, -28, 2)} ${pt(96, -8, 2)}L${pt(96, 12, 2)}`}/>
        {/* Subtle dashed feed-to-metrics sensor line */}
        <path d={`M${pt(-52, -24, 2)}L${pt(-72, -38, 2)}L${pt(-56, -54, 2)}`} strokeDasharray="4 4" opacity=".6"/>
      </g>

      {/* Soft blurred layered contact shadows under the 4 major assemblies */}
      <g filter={`url(#${shadowId})`} opacity={isDarkTheme ? '.28' : '.11'}>
        <path fill={colors.shadow} d={boxFace(-131, -4, -1, -73, -4, -1, -73, 49, -1, -131, 49, -1)}/>
        <path fill={colors.shadow} d={boxFace(28, 4, -1, 127, 4, -1, 127, 101, -1, 28, 101, -1)}/>
        <path fill={colors.shadow} d={boxFace(-6, -42, -1, 71, -42, -1, 71, 26, -1, -6, 26, -1)}/>
        <path fill={colors.shadow} d={boxFace(-81, -98, -1, 11, -98, -1, 11, -59, -1, -81, -59, -1)}/>
      </g>

      {/* ==================== 1. TOKEN INPUT HOPPER (Back-Left) ==================== */}
      {/* Base flange */}
      <RoundedBox aC={-102} bC={18} ha={26} hb={26} c0={0} c1={8} r={5}
        top={`url(#${bodyTopId})`} left={`url(#${bodyLeftId})`} right={`url(#${bodyRightId})`}
        outline={colors.outline} strokeWidth={1.5} rimHighlight={rimHighlight}/>
      {/* Hopper back-left and back-right walls */}
      <path d={boxFace(-124, 38, 8, -80, 38, 8, -80, 38, 122, -124, 38, 122)}
        fill={`url(#${bodyRightId})`} stroke={colors.outline} strokeWidth="1.5" strokeLinejoin="round"/>
      <path d={boxFace(-124, -4, 8, -124, 38, 8, -124, 38, 122, -124, -4, 122)}
        fill={`url(#${bodyLeftId})`} stroke={colors.outline} strokeWidth="1.5" strokeLinejoin="round"/>
      {/* Crisp hopper upper rim highlight */}
      <path d={`M${pt(-124, -4, 121.2)}L${pt(-124, 38, 121.2)}L${pt(-80, 38, 121.2)}`}
        fill="none" stroke={rimHighlight} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>

      {/* Animated vertical stack of "T" coins shifting smoothly downward */}
      <g clipPath={`url(#${hopperClipId})`}>
        <motion.g style={{ transform: hopperDropTransform }}>
          {[22, 32, 42, 52, 62, 72, 82, 92, 102].map((c, idx) => (
            <FlatTokenCoin key={c} aC={-102} bC={16} c={c} rx={17} thick={6} colors={colors} coinFills={coinFills} showT={idx === 8}/>
          ))}
          {/* Fresh token fading in cleanly at the very top of the hopper */}
          <motion.g style={{ opacity: topCoinOpacity }}>
            <FlatTokenCoin aC={-102} bC={16} c={112} rx={17} thick={6} colors={colors} coinFills={coinFills} showT/>
          </motion.g>
        </motion.g>
      </g>

      {/* Hopper front-left guide rail & discharge arch collar */}
      <path d={boxFace(-124, -4, 8, -112, -4, 8, -112, -4, 122, -124, -4, 122)}
        fill={`url(#${bodyLeftId})`} stroke={colors.outline} strokeWidth="1.45" strokeLinejoin="round"/>
      <RoundedBox aC={-84} bC={-6} ha={10} hb={20} c0={8} c1={58} r={4}
        top={`url(#${bodyTopId})`} left={`url(#${bodyLeftId})`} right={`url(#${bodyRightId})`}
        outline={colors.outline} strokeWidth={1.55} rimHighlight={rimHighlight}/>

      {/* ==================== 2. AI PROCESSING UNIT (Back-Right) ==================== */}
      <RoundedBox aC={76} bC={54} ha={44} hb={42} c0={0} c1={46} r={8}
        top={`url(#${bodyTopId})`} left={`url(#${bodyLeftId})`} right={`url(#${bodyRightId})`}
        outline={colors.outline} strokeWidth={1.85} rimHighlight={rimHighlight}/>
      {/* Heatsink fin arrays with metallic bevel depth along all 4 edges of the AI unit top */}
      {[-28, -20, -12, -4, 4, 12, 20, 28].map(offset => (
        <g key={offset} strokeLinecap="round">
          {/* Back-right fins */}
          <line x1={proj(76 + offset, 84, 46)[0]} y1={proj(76 + offset, 84, 46)[1]}
            x2={proj(76 + offset, 93, 46)[0]} y2={proj(76 + offset, 93, 46)[1]}
            stroke={colors.fin} strokeWidth="2.3"/>
          <line x1={proj(76 + offset - .7, 84.5, 46.6)[0]} y1={proj(76 + offset - .7, 84.5, 46.6)[1]}
            x2={proj(76 + offset - .7, 92.5, 46.6)[0]} y2={proj(76 + offset - .7, 92.5, 46.6)[1]}
            stroke={colors.finHighlight} strokeWidth=".85" opacity=".7"/>
          {/* Front-right fins */}
          <line x1={proj(108, 54 + offset, 46)[0]} y1={proj(108, 54 + offset, 46)[1]}
            x2={proj(117, 54 + offset, 46)[0]} y2={proj(117, 54 + offset, 46)[1]}
            stroke={colors.fin} strokeWidth="2.3"/>
          <line x1={proj(108.5, 54 + offset + .7, 46.6)[0]} y1={proj(108.5, 54 + offset + .7, 46.6)[1]}
            x2={proj(116.5, 54 + offset + .7, 46.6)[0]} y2={proj(116.5, 54 + offset + .7, 46.6)[1]}
            stroke={colors.finHighlight} strokeWidth=".85" opacity=".7"/>
        </g>
      ))}
      {/* Central recessed AI Processing Core label plate with inner bevel */}
      <path d={boxFace(52, 32, 46.5, 100, 32, 46.5, 100, 76, 46.5, 52, 76, 46.5)}
        fill={`url(#${bodyLeftId})`} stroke={colors.outline} strokeWidth="1.25" strokeLinejoin="round"/>
      <path d={`M${pt(53.5, 33.5, 46.8)}L${pt(98.5, 33.5, 46.8)}L${pt(98.5, 74.5, 46.8)}`}
        fill="none" stroke={rimHighlight} strokeWidth=".95" strokeLinecap="round" strokeLinejoin="round"/>
      <g transform={`translate(${aiCoreX.toFixed(2)} ${aiCoreY.toFixed(2)}) matrix(1 ${slope} -1 ${slope} 0 0)`}>
        <text x="0" y="-4" textAnchor="middle" fill={colors.outline} fontSize="11.5" fontWeight="800"
          fontFamily="Inter, system-ui, sans-serif">AI</text>
        <text x="0" y="7" textAnchor="middle" fill={colors.callout} fontSize="6.8" fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif" letterSpacing="0.04em">PROCESSING</text>
        <text x="0" y="15" textAnchor="middle" fill={colors.callout} fontSize="6.8" fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif" letterSpacing="0.04em">CORE</text>
      </g>
      {/* Front-left I/O ports facing the scanner + breathing neon green active LED */}
      {[56, 74].map(a => (
        <path key={a} d={boxFace(a - 6, 12, 16, a + 6, 12, 16, a + 6, 12, 26, a - 6, 12, 26)}
          fill={colors.darkLeft} stroke={colors.outline} strokeWidth="1.1"/>
      ))}
      <circle cx={aiLedX} cy={aiLedY} r="3.4" fill={colors.darkLeft} stroke={colors.outline} strokeWidth=".9"/>
      <motion.circle cx={aiLedX} cy={aiLedY} r="6.8" fill={colors.lamp} fillOpacity=".42"
        filter={`url(#${glowId})`} style={{ opacity: coreBreath }}/>
      <motion.circle cx={aiLedX} cy={aiLedY} r="3.2" fill={colors.activeLamp}
        filter={`url(#${glowId})`} style={{ opacity: coreBreath }}/>

      {/* ==================== 3. SIGNAL ARROWS (Scanner -> AI Core) ==================== */}
      {/* Arrow 1 */}
      <motion.g style={{ transform: arrow1Nudge }}>
        <path d={`M${pt(50, 8, 22)}L${pt(50, 26, 22)}`} stroke={colors.outline} strokeWidth="5.4" strokeLinecap="round"/>
        <path d={`M${pt(50, 8, 22)}L${pt(50, 26, 22)}`} stroke={colors.arrowIdle} strokeWidth="3.4" strokeLinecap="round"/>
        <motion.path d={`M${pt(50, 8, 22)}L${pt(50, 26, 22)}`} stroke={colors.activeLamp} strokeWidth="3.8" strokeLinecap="round"
          filter={`url(#${glowId})`} style={{ opacity: arrow1Glow }}/>
        <path d={`M${pt(44, 21, 22)}L${pt(50, 29, 22)}L${pt(56, 21, 22)}`}
          fill="none" stroke={colors.outline} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
        <motion.path d={`M${pt(44, 21, 22)}L${pt(50, 29, 22)}L${pt(56, 21, 22)}`}
          fill="none" stroke={colors.activeLamp} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          filter={`url(#${glowId})`} style={{ opacity: arrow1Glow }}/>
      </motion.g>
      {/* Arrow 2 */}
      <motion.g style={{ transform: arrow2Nudge }}>
        <path d={`M${pt(68, 4, 18)}L${pt(68, 22, 18)}`} stroke={colors.outline} strokeWidth="5.4" strokeLinecap="round"/>
        <path d={`M${pt(68, 4, 18)}L${pt(68, 22, 18)}`} stroke={colors.arrowIdle} strokeWidth="3.4" strokeLinecap="round"/>
        <motion.path d={`M${pt(68, 4, 18)}L${pt(68, 22, 18)}`} stroke={colors.activeLamp} strokeWidth="3.8" strokeLinecap="round"
          filter={`url(#${glowId})`} style={{ opacity: arrow2Glow }}/>
        <path d={`M${pt(62, 17, 18)}L${pt(68, 25, 18)}L${pt(74, 17, 18)}`}
          fill="none" stroke={colors.outline} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
        <motion.path d={`M${pt(62, 17, 18)}L${pt(68, 25, 18)}L${pt(74, 17, 18)}`}
          fill="none" stroke={colors.activeLamp} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          filter={`url(#${glowId})`} style={{ opacity: arrow2Glow }}/>
      </motion.g>

      {/* ==================== 4. FEED TRACK + SLIDING "T" TOKENS ==================== */}
      {/* Support stanchion legs under the angled feed track */}
      {[-62, -16].map(a => (
        <RoundedBox key={a} aC={a} bC={-20} ha={4.5} hb={4.5} c0={0} c1={30} r={2}
          top={`url(#${bodyTopId})`} left={`url(#${bodyLeftId})`} right={`url(#${bodyRightId})`}
          outline={colors.outline} strokeWidth={1.3}/>
      ))}
      {/* Main feed track bed */}
      <RoundedBox aC={-32} bC={-6} ha={48} hb={18} c0={28} c1={42} r={4}
        top={`url(#${trackTopId})`} left={`url(#${bodyLeftId})`} right={`url(#${bodyRightId})`}
        outline={colors.outline} strokeWidth={1.6} rimHighlight={rimHighlight}/>
      {/* Machined track side rollers with inner hubs */}
      {[-68, -46, -24, -2].map(a => {
        const [rx, ry] = proj(a, -24, 34)
        return <g key={a}>
          <circle cx={rx} cy={ry} r="4.4" fill={colors.roller} stroke={colors.outline} strokeWidth="1.2"/>
          <circle cx={rx} cy={ry} r="1.7" fill={colors.rollerHub}/>
        </g>
      })}

      {/* 3 smoothly sliding evenly-spaced "T" tokens along the feed track */}
      <SlidingTrackToken aStart={-72} aEnd={-36} progress={progress} fadeIn colors={colors} coinFills={coinFills}/>
      <SlidingTrackToken aStart={-36} aEnd={0} progress={progress} colors={colors} coinFills={coinFills}/>
      <SlidingTrackToken aStart={0} aEnd={36} progress={progress} fadeOut colors={colors} coinFills={coinFills}/>

      {/* ==================== 5. CONSUMPTION SCANNER UNIT (Center) ==================== */}
      {/* Main ribbed scanner arch housing */}
      <RoundedBox aC={28} bC={-6} ha={22} hb={22} c0={0} c1={66} r={7}
        top={`url(#${bodyTopId})`} left={`url(#${bodyLeftId})`} right={`url(#${bodyRightId})`}
        outline={colors.outline} strokeWidth={1.8} rimHighlight={rimHighlight}/>
      {/* Left intake slot opening (glows neon green when scanning a token) */}
      <path d={boxFace(6, -18, 34, 6, 6, 34, 6, 6, 48, 6, -18, 48)}
        fill={colors.darkLeft} stroke={colors.outline} strokeWidth="1.2"/>
      <motion.path d={boxFace(6, -18, 34, 6, 6, 34, 6, 6, 48, 6, -18, 48)}
        fill={colors.activeLamp} filter={`url(#${glowId})`} style={{ opacity: scannerPulse }}/>
      {/* Cooling louver slits on scanner front-left side */}
      {[14, 20, 26, 32, 38].map(a => (
        <line key={a} x1={proj(a, -28, 36)[0]} y1={proj(a, -28, 36)[1]}
          x2={proj(a, -28, 54)[0]} y2={proj(a, -28, 54)[1]}
          stroke={colors.fin} strokeWidth="2.1" strokeLinecap="round"/>
      ))}
      {/* Scanner top status blink LED */}
      <circle cx={proj(28, -6, 66.5)[0]} cy={proj(28, -6, 66.5)[1]} r="4.2" fill={colors.darkLeft} stroke={colors.outline} strokeWidth=".9"/>
      <motion.circle cx={proj(28, -6, 66.5)[0]} cy={proj(28, -6, 66.5)[1]} r="8" fill={colors.lamp} fillOpacity=".45"
        filter={`url(#${glowId})`} style={{ opacity: scannerPulse }}/>
      <motion.circle cx={proj(28, -6, 66.5)[0]} cy={proj(28, -6, 66.5)[1]} r="4.2" fill={colors.activeLamp}
        filter={`url(#${glowId})`} style={{ opacity: scannerPulse }}/>

      {/* Compact front-right readout wedge on the scanner */}
      <RoundedBox aC={50} bC={-26} ha={18} hb={16} c0={0} c1={32} r={5}
        top={`url(#${bodyTopId})`} left={`url(#${bodyLeftId})`} right={`url(#${bodyRightId})`}
        outline={colors.outline} strokeWidth={1.55} rimHighlight={rimHighlight}/>
      <path d={scannerScreenPath} fill={`url(#${screenGradId})`} stroke={colors.outline} strokeWidth="1.2" strokeLinejoin="round"/>
      {/* Subtle diagonal glass reflection clipped to the scanner readout screen */}
      <g clipPath={`url(#${scannerClipId})`}>
        <path d={boxFace(34, -38, 32.6, 51, -38, 32.6, 39, -14, 32.6, 34, -14, 32.6)}
          fill={colors.highlight} opacity={isDarkTheme ? '.07' : '.12'}/>
      </g>
      <g transform={`translate(${scannerReadX.toFixed(2)} ${scannerReadY.toFixed(2)}) matrix(1 ${slope} -1 ${slope} 0 0)`}>
        <text x="0" y="-3" textAnchor="middle" fill={colors.screenMuted} fontSize="4.2" fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif">COUNT</text>
        <text x="0" y="5.5" textAnchor="middle" fill={colors.activeLamp} fontSize="6.2" fontWeight="800"
          fontFamily="ui-monospace, SFMono-Regular, monospace">{formattedCount}</text>
      </g>

      {/* ==================== 6. CONSUMPTION METRICS PANEL (Front-Left) ==================== */}
      <RoundedBox aC={-36} bC={-76} ha={42} hb={15} c0={0} c1={48} r={6}
        top={`url(#${bodyTopId})`} left={`url(#${bodyLeftId})`} right={`url(#${bodyRightId})`}
        outline={colors.outline} strokeWidth={1.75} rimHighlight={rimHighlight}/>
      {/* Recessed dark bezel screen on the front-left face */}
      <path d={metricsScreenPath} fill={`url(#${screenGradId})`} stroke={colors.outline} strokeWidth="1.4" strokeLinejoin="round"/>
      {/* Subtle inner bezel highlight + clipped diagonal glass reflection on Metrics screen */}
      <path d={`M${pt(-71.8, -91, 9.2)}L${pt(-0.2, -91, 9.2)}L${pt(-0.2, -91, 40.8)}`}
        fill="none" stroke={colors.highlight} strokeOpacity=".12" strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round"/>
      <g clipPath={`url(#${metricsClipId})`}>
        <path d={boxFace(-75, -91, 8, -32, -91, 8, -50, -91, 44, -75, -91, 44)}
          fill={colors.highlight} opacity={isDarkTheme ? '.06' : '.10'}/>
      </g>
      {/* Live telemetry text + 8-segment neon green progress bar projected onto the front-left plane */}
      <g transform={`translate(${metricsScreenX.toFixed(2)} ${metricsScreenY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
        <text x="-32" y="-7" fill={colors.screenText} fontSize="5.5" fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif" letterSpacing="0.03em">TOKEN CONSUMPTION</text>
        <text x="-31" y="2.5" fill={colors.screenMuted} fontSize="5.4" fontWeight="600"
          fontFamily="ui-monospace, SFMono-Regular, monospace">TOTAL: {formattedCount}</text>
        {/* 8-segment animated meter bar */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
          <MeterSegment key={i} x={-31 + i * 7.6} y={7} index={i} progress={progress} colors={colors} glowFilter={`url(#${glowId})`}/>
        ))}
      </g>
    </motion.g>
  </svg>
}
