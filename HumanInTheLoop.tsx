import { useId, useRef, useSyncExternalStore, type SVGProps } from 'react'
import { motion, useAnimationFrame, useMotionValue, useTransform, type MotionValue } from 'framer-motion'
import { useReducedMotionPreference } from './ServerTower'
import './server-tower.css'

const slope = 0.52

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
  baseTop: ['#ffffff', '#eef1f6'],
  pinstripe: '#c9ced6',
  highlight: '#ffffff',
  shadow: '#2b323b',
  outline: '#565d67',
  plinthTop: ['#f5f7fa', '#e5eaf0'],
  plinthLeft: '#e4e8ef',
  plinthRight: '#cfd6e0',
  consoleTop: ['#ffffff', '#edf1f6'],
  consoleLeft: ['#f8fafc', '#e8edf3'],
  consoleRight: ['#e3e7ee', '#cdd4df'],
  seam: '#c2cad4',
  wellFill: '#d3dae3',
  wellInner: '#b5bfcc',
  wellStroke: '#7f8895',
  aiBtnTop: ['#ffffff', '#e6ebf2'],
  aiBtnLeft: ['#eef2f7', '#dae0e8'],
  aiBtnRight: ['#d7dde6', '#c1c9d4'],
  aiBtnCapRing: '#cfd6e0',
  humanBtnTop: ['#4a5360', '#343B44'],
  humanBtnLeft: ['#38404a', '#292f37'],
  humanBtnRight: ['#2b313a', '#1f242b'],
  humanBtnBevel: '#6d7785',
  panelFill: ['#f3f6fa', '#e6ebf2'],
  panelStroke: '#aeb6c2',
  panelInset: '#ffffff',
  iconIdle: '#454e5a',
  iconSubtle: '#7b8594',
  iconCoreIdle: '#cfd6e0',
  humanIconIdle: '#343B44',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  baseTop: ['#383838', '#2b2b2b'],
  pinstripe: '#606060',
  highlight: '#ffffff',
  shadow: '#0d1014',
  outline: '#a8a8a8',
  plinthTop: ['#454b55', '#353a43'],
  plinthLeft: '#353a43',
  plinthRight: '#272b32',
  consoleTop: ['#525965', '#414752'],
  consoleLeft: ['#414752', '#323740'],
  consoleRight: ['#31363f', '#23272e'],
  seam: '#5c6470',
  wellFill: '#22262d',
  wellInner: '#181b20',
  wellStroke: '#666f7d',
  aiBtnTop: ['#76808f', '#5d6673'],
  aiBtnLeft: ['#5a626f', '#464d58'],
  aiBtnRight: ['#474e59', '#353a43'],
  aiBtnCapRing: '#8892a1',
  humanBtnTop: ['#38404b', '#272d35'],
  humanBtnLeft: ['#2b313a', '#1e2228'],
  humanBtnRight: ['#20252c', '#16191e'],
  humanBtnBevel: '#5b6472',
  panelFill: ['#2a2f37', '#20242b'],
  panelStroke: '#5e6673',
  panelInset: '#4d5561',
  iconIdle: '#c8d0dc',
  iconSubtle: '#8e97a6',
  iconCoreIdle: '#454d59',
  humanIconIdle: '#dce2eb',
  lamp: '#00ff66',
  activeLamp: '#66ff99'
}

function buildRoundedLoop(aC: number, bC: number, ha: number, hb: number, c: number, r: number) {
  const a0 = aC - ha
  const a1 = aC + ha
  const b0 = bC - hb
  const b1 = bC + hb
  return `M${pt(a0 + r, b0, c)}L${pt(a1 - r, b0, c)}Q${pt(a1, b0, c)} ${pt(a1, b0 + r, c)}
    L${pt(a1, b1 - r, c)}Q${pt(a1, b1, c)} ${pt(a1 - r, b1, c)}
    L${pt(a0 + r, b1, c)}Q${pt(a0, b1, c)} ${pt(a0, b1 - r, c)}
    L${pt(a0, b0 + r, c)}Q${pt(a0, b0, c)} ${pt(a0 + r, b0, c)}Z`
}

function buildWellClipPath(aC: number, bC: number, ha: number, hb: number, c: number, r: number) {
  const a0 = aC - ha
  const a1 = aC + ha
  const b0 = bC - hb
  const b1 = bC + hb
  const q = r / 4
  const h = r / 2
  const [lx] = proj(a0 + q, b0 + q, c)
  const [rx] = proj(a1 - q, b1 - q, c)
  return (
    `M${pt(a0 + q, b0 + q, c)}` +
    `Q${pt(a0 + h, b0, c)} ${pt(a0 + r, b0, c)}` +
    `L${pt(a1 - r, b0, c)}` +
    `Q${pt(a1 - h, b0, c)} ${pt(a1 - q, b0 + q, c)}` +
    `Q${pt(a1, b0 + h, c)} ${pt(a1, b0 + r, c)}` +
    `L${pt(a1, b1 - r, c)}` +
    `Q${pt(a1, b1 - h, c)} ${pt(a1 - q, b1 - q, c)}` +
    `L${(rx + 28).toFixed(2)} -280L${(lx - 28).toFixed(2)} -280Z`
  )
}

function BasePlate({ width, height, corner, palette, topFill, pinstripe, highlight, isDark }: {
  width: number, height: number, corner: number, palette: string[], topFill?: string,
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

  return <g stroke={outline} strokeWidth="2.3" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={topFill ?? top} d={topPath}/>
    <path transform="scale(.986)" fill="none" stroke={highlight} strokeOpacity={isDark ? '.08' : '.72'}
      strokeWidth="1.2" d={topPath}/>
    <path transform="scale(.945)" fill="none" stroke={pinstripe} strokeWidth="1.5" d={topPath}/>
  </g>
}

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 2, rimHighlight }: {
  aC: number, bC: number, ha: number, hb: number, c0: number, c1: number, r: number,
  top: string, left: string, right: string, outline: string, strokeWidth?: number, rimHighlight?: string
}) {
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
    `M${pt(a0 + r, b0, c1 - 0.8)}L${pt(a1 - r, b0, c1 - 0.8)}Q${pt(a1, b0, c1 - 0.8)} ${pt(a1, b0 + r, c1 - 0.8)}
     L${pt(a1, b1 - r, c1 - 0.8)}`

  return <g stroke={outline} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round">
    <path fill={left} stroke="none" d={leftWall}/>
    <path fill={right} stroke="none" d={rightWall}/>
    <path fill="none" d={outerRim}/>
    <path fill={top} d={buildRoundedLoop(aC, bC, ha, hb, c1, r)}/>
    {rimHighlight && <path fill="none" stroke={rimHighlight} strokeWidth="1.1" d={topHighlight}/>}
  </g>
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

function plateau(p: number, riseStart: number, riseEnd: number, fallStart: number, fallEnd: number) {
  if (p <= riseStart || p >= fallEnd) return 0
  if (p < riseEnd) return easeInOut((p - riseStart) / (riseEnd - riseStart))
  if (p <= fallStart) return 1
  return 1 - easeInOut((p - fallStart) / (fallEnd - fallStart))
}

const cycleDuration = 4200

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

// Console & button static geometry constants
const PLINTH_HA = 100
const PLINTH_HB = 48
const PLINTH_C0 = 0
const PLINTH_C1 = 14
const PLINTH_R = 14

const CONSOLE_HA = 86
const CONSOLE_HB = 36
const CONSOLE_C0 = 14
const CONSOLE_C1 = 78
const CONSOLE_R = 12

const BTN_LEFT_A = -37
const BTN_RIGHT_A = 37
const BTN_HA = 27
const BTN_HB = 17
const BTN_R = 14
const BTN_C0 = 74
const BTN_C1 = 96
const BTN_TRAVEL = 11.5

const WELL_HA = 30
const WELL_HB = 20
const WELL_R = 16.5

const CPU_PIN_OFFSETS = [-5.8, 0, 5.8] as const

export type HumanInTheLoopProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function HumanInTheLoop({ theme = 'system', paused = false, style, ...props }: HumanInTheLoopProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const isDarkTheme = theme === 'system' ? prefersDark : theme === 'dark'
  const colors = isDarkTheme ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start in the Human approval phase so static / reduced-motion view displays the active neon-green approval state
  const progress = useMotionValue(0.70)
  const hovering = useMotionValue(0)

  // Phase 1 (0.02..0.46): Left AI button presses down & AI chip pulses neon green
  const aiPress = useTransform(progress, p => plateau(p, 0.02, 0.12, 0.34, 0.46))
  const aiGlow = useTransform(progress, p => {
    const env = plateau(p, 0.05, 0.14, 0.34, 0.44)
    if (env <= 0) return 0
    const pulse = 0.86 + 0.14 * Math.sin(((p - 0.14) / 0.20) * Math.PI * 2)
    return env * pulse
  })
  const aiHaloOpacity = useTransform(aiGlow, g => g * 0.34)
  const aiTintOpacity = useTransform(aiGlow, g => g * 0.15)
  const aiBtnTransform = useTransform(aiPress, v => `matrix(1, 0, 0, 1, 0, ${(v * BTN_TRAVEL).toFixed(2)})`)

  // Phase 2 (0.50..0.96): Right charcoal Human button presses down & Human icon + rim glow neon green
  const humanPress = useTransform(progress, p => plateau(p, 0.50, 0.60, 0.84, 0.96))
  const humanGlow = useTransform(progress, p => {
    const env = plateau(p, 0.53, 0.62, 0.84, 0.94)
    if (env <= 0) return 0
    const pulse = 0.88 + 0.12 * Math.sin(((p - 0.62) / 0.22) * Math.PI * 2)
    return env * pulse
  })
  const humanHaloOpacity = useTransform(humanGlow, g => g * 0.38)
  const humanTintOpacity = useTransform(humanGlow, g => g * 0.16)
  const humanBtnTransform = useTransform(humanPress, v => `matrix(1, 0, 0, 1, 0, ${(v * BTN_TRAVEL).toFixed(2)})`)

  // Front-left face origin for isometric shear matrix(1, slope, 0, 1, faceX, faceY)
  const [faceX, faceY] = proj(0, -CONSOLE_HB, (CONSOLE_C0 + CONSOLE_C1) / 2)

  // Soft shadows & bevel highlights
  const plinthShadow = buildRoundedLoop(0, 0, PLINTH_HA + 6, PLINTH_HB + 6, -2, PLINTH_R + 4)
  const consoleShadow = buildRoundedLoop(0, 0, CONSOLE_HA + 4, CONSOLE_HB + 4, PLINTH_C1 + 0.3, CONSOLE_R + 2)
  const consoleTopBevel = buildRoundedLoop(0, 0, CONSOLE_HA - 4.5, CONSOLE_HB - 4.5, CONSOLE_C1, CONSOLE_R - 3)

  // Recessed top button wells
  const leftWellLoop = buildRoundedLoop(BTN_LEFT_A, 0, WELL_HA, WELL_HB, CONSOLE_C1, WELL_R)
  const leftWellInner = buildRoundedLoop(BTN_LEFT_A, 0, WELL_HA - 2.5, WELL_HB - 2.5, CONSOLE_C1, WELL_R - 2)
  const rightWellLoop = buildRoundedLoop(BTN_RIGHT_A, 0, WELL_HA, WELL_HB, CONSOLE_C1, WELL_R)
  const rightWellInner = buildRoundedLoop(BTN_RIGHT_A, 0, WELL_HA - 2.5, WELL_HB - 2.5, CONSOLE_C1, WELL_R - 2)

  // Button top-cap inner detail rings
  const leftBtnCapRim = buildRoundedLoop(BTN_LEFT_A, 0, BTN_HA - 4.2, BTN_HB - 3.6, BTN_C1, BTN_R - 3.2)
  const rightBtnCapRim = buildRoundedLoop(BTN_RIGHT_A, 0, BTN_HA - 4.2, BTN_HB - 3.6, BTN_C1, BTN_R - 3.2)
  const leftBtnOuterRim = buildRoundedLoop(BTN_LEFT_A, 0, BTN_HA, BTN_HB, BTN_C1, BTN_R)
  const rightBtnOuterRim = buildRoundedLoop(BTN_RIGHT_A, 0, BTN_HA, BTN_HB, BTN_C1, BTN_R)

  // Exact well clip paths so depressing buttons sink cleanly into the console deck
  const leftWellClipPath = buildWellClipPath(BTN_LEFT_A, 0, WELL_HA - 0.8, WELL_HB - 0.8, CONSOLE_C1, WELL_R - 0.5)
  const rightWellClipPath = buildWellClipPath(BTN_RIGHT_A, 0, WELL_HA - 0.8, WELL_HB - 0.8, CONSOLE_C1, WELL_R - 0.5)

  // Center top seam dividing AI and Human zones
  const topSeamLine = `M${pt(0, -CONSOLE_HB + 6, CONSOLE_C1)}L${pt(0, CONSOLE_HB - 6, CONSOLE_C1)}`

  // Unique SVG defs IDs
  const baseTopId = `hitl-btop-${uid}`
  const plinthTopId = `hitl-ptop-${uid}`
  const consoleTopId = `hitl-ctop-${uid}`
  const consoleLeftId = `hitl-cleft-${uid}`
  const consoleRightId = `hitl-cright-${uid}`
  const aiBtnTopId = `hitl-aitop-${uid}`
  const aiBtnLeftId = `hitl-aileft-${uid}`
  const aiBtnRightId = `hitl-airight-${uid}`
  const humanBtnTopId = `hitl-htop-${uid}`
  const humanBtnLeftId = `hitl-hleft-${uid}`
  const humanBtnRightId = `hitl-hright-${uid}`
  const panelGradId = `hitl-panel-${uid}`
  const shadowFilterId = `hitl-shd-${uid}`
  const glowFilterId = `hitl-glow-${uid}`
  const leftWellClipId = `hitl-lclip-${uid}`
  const rightWellClipId = `hitl-rclip-${uid}`

  const rimHighlight = isDarkTheme ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.82)'

  return <svg viewBox="0 0 660 611" fill="none" role="img"
    aria-label="Isometric human-in-the-loop dual-control console alternating between AI processing and human approval buttons"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTop[0]}/>
        <stop offset="100%" stopColor={colors.baseTop[1]}/>
      </linearGradient>
      <linearGradient id={plinthTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthTop[0]}/>
        <stop offset="100%" stopColor={colors.plinthTop[1]}/>
      </linearGradient>
      <linearGradient id={consoleTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.consoleTop[0]}/>
        <stop offset="100%" stopColor={colors.consoleTop[1]}/>
      </linearGradient>
      <linearGradient id={consoleLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.consoleLeft[0]}/>
        <stop offset="100%" stopColor={colors.consoleLeft[1]}/>
      </linearGradient>
      <linearGradient id={consoleRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.consoleRight[0]}/>
        <stop offset="100%" stopColor={colors.consoleRight[1]}/>
      </linearGradient>
      <linearGradient id={aiBtnTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.aiBtnTop[0]}/>
        <stop offset="100%" stopColor={colors.aiBtnTop[1]}/>
      </linearGradient>
      <linearGradient id={aiBtnLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.aiBtnLeft[0]}/>
        <stop offset="100%" stopColor={colors.aiBtnLeft[1]}/>
      </linearGradient>
      <linearGradient id={aiBtnRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.aiBtnRight[0]}/>
        <stop offset="100%" stopColor={colors.aiBtnRight[1]}/>
      </linearGradient>
      <linearGradient id={humanBtnTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.humanBtnTop[0]}/>
        <stop offset="100%" stopColor={colors.humanBtnTop[1]}/>
      </linearGradient>
      <linearGradient id={humanBtnLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.humanBtnLeft[0]}/>
        <stop offset="100%" stopColor={colors.humanBtnLeft[1]}/>
      </linearGradient>
      <linearGradient id={humanBtnRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.humanBtnRight[0]}/>
        <stop offset="100%" stopColor={colors.humanBtnRight[1]}/>
      </linearGradient>
      <linearGradient id={panelGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.panelFill[0]}/>
        <stop offset="100%" stopColor={colors.panelFill[1]}/>
      </linearGradient>
      <filter id={shadowFilterId} x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur stdDeviation="4"/>
      </filter>
      <filter id={glowFilterId} x="-45%" y="-45%" width="190%" height="190%">
        <feGaussianBlur stdDeviation="3.4"/>
      </filter>
      <clipPath id={leftWellClipId}>
        <path d={leftWellClipPath}/>
      </clipPath>
      <clipPath id={rightWellClipId}>
        <path d={rightWellClipPath}/>
      </clipPath>
    </defs>

    {running && <Clock progress={progress} hovering={hovering}/>}

    <motion.g className="hitl-art" transform="translate(330 388)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} topFill={`url(#${baseTopId})`}
        pinstripe={colors.pinstripe} highlight={colors.highlight} isDark={isDarkTheme}/>

      {/* Soft contact shadow beneath raised plinth */}
      <path d={plinthShadow} fill={colors.shadow} opacity={isDarkTheme ? '.28' : '.10'}
        filter={`url(#${shadowFilterId})`}/>

      {/* Raised centered plinth */}
      <RoundedBox aC={0} bC={0} ha={PLINTH_HA} hb={PLINTH_HB} c0={PLINTH_C0} c1={PLINTH_C1} r={PLINTH_R}
        top={`url(#${plinthTopId})`} left={colors.plinthLeft} right={colors.plinthRight}
        outline={colors.outline} strokeWidth={2} rimHighlight={rimHighlight}/>

      {/* Contact shadow of console seated on plinth */}
      <path d={consoleShadow} fill={colors.shadow} opacity={isDarkTheme ? '.32' : '.12'}/>

      {/* Main dual-control console body */}
      <RoundedBox aC={0} bC={0} ha={CONSOLE_HA} hb={CONSOLE_HB} c0={CONSOLE_C0} c1={CONSOLE_C1} r={CONSOLE_R}
        top={`url(#${consoleTopId})`} left={`url(#${consoleLeftId})`} right={`url(#${consoleRightId})`}
        outline={colors.outline} strokeWidth={2.1} rimHighlight={rimHighlight}/>

      {/* Crisp inset top-rim bevel highlight */}
      <path d={consoleTopBevel} fill="none" stroke={colors.highlight}
        strokeOpacity={isDarkTheme ? '.10' : '.62'} strokeWidth="1.2"/>

      {/* Subtle center divider seam on top deck */}
      <path d={topSeamLine} fill="none" stroke={colors.seam} strokeWidth="1.25"
        strokeLinecap="round" opacity=".7"/>

      {/* Front-left face: two recessed rounded icon panels (Left: AI/CPU chip, Right: Human bust) */}
      <g transform={`matrix(1 ${slope} 0 1 ${faceX.toFixed(2)} ${faceY.toFixed(2)})`}>
        {/* Subtle vertical divider between left and right panels */}
        <line x1="0" y1="-21" x2="0" y2="21" stroke={colors.seam} strokeWidth="1.3"
          strokeLinecap="round" opacity=".65"/>

        {/* Left recessed panel: AI / CPU chip */}
        <g transform={`translate(${BTN_LEFT_A} 0)`}>
          {/* Gaussian neon green outer halo when AI button is active */}
          <motion.rect x="-29" y="-22.5" width="58" height="45" rx="10.5" fill="none"
            stroke={colors.lamp} strokeWidth="6.5" filter={`url(#${glowFilterId})`}
            style={{ opacity: aiHaloOpacity }}/>
          {/* Recessed panel body */}
          <rect x="-28" y="-21.5" width="56" height="43" rx="9.5" fill={`url(#${panelGradId})`}
            stroke={colors.panelStroke} strokeWidth="1.8"/>
          {/* Subtle inner bevel rim */}
          <rect x="-26" y="-19.5" width="52" height="39" rx="7.8" fill="none"
            stroke={colors.panelInset} strokeOpacity={isDarkTheme ? '.32' : '.85'} strokeWidth="1"/>
          {/* Soft neon green inner wash when active */}
          <motion.rect x="-27" y="-20.5" width="54" height="41" rx="8.5" fill={colors.lamp}
            style={{ opacity: aiTintOpacity }}/>
          {/* Crisp neon green active border */}
          <motion.rect x="-28" y="-21.5" width="56" height="43" rx="9.5" fill="none"
            stroke={colors.activeLamp} strokeWidth="2.4" style={{ opacity: aiGlow }}/>

          {/* Idle AI / CPU chip icon (square die with radiating pins) */}
          <g stroke={colors.iconIdle} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {CPU_PIN_OFFSETS.map(offset => (
              <g key={offset}>
                <line x1={offset} y1="-14.2" x2={offset} y2="-9.6"/>
                <line x1={offset} y1="9.6" x2={offset} y2="14.2"/>
                <line x1="-14.2" y1={offset} x2="-9.6" y2={offset}/>
                <line x1="9.6" y1={offset} x2="14.2" y2={offset}/>
              </g>
            ))}
            <rect x="-9.4" y="-9.4" width="18.8" height="18.8" rx="3.4"
              fill={isDarkTheme ? '#313742' : '#ffffff'}/>
            <rect x="-4.4" y="-4.4" width="8.8" height="8.8" rx="1.6"
              fill={colors.iconCoreIdle} stroke={colors.iconSubtle} strokeWidth="1.4"/>
          </g>

          {/* Active neon green AI / CPU chip overlay */}
          <motion.g style={{ opacity: aiGlow }}>
            <g stroke={colors.lamp} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"
              filter={`url(#${glowFilterId})`} opacity=".55">
              <rect x="-9.4" y="-9.4" width="18.8" height="18.8" rx="3.4" fill="none"/>
              <rect x="-4.4" y="-4.4" width="8.8" height="8.8" rx="1.6" fill={colors.lamp}/>
            </g>
            <g stroke={colors.activeLamp} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              {CPU_PIN_OFFSETS.map(offset => (
                <g key={offset}>
                  <line x1={offset} y1="-14.2" x2={offset} y2="-9.6"/>
                  <line x1={offset} y1="9.6" x2={offset} y2="14.2"/>
                  <line x1="-14.2" y1={offset} x2="-9.6" y2={offset}/>
                  <line x1="9.6" y1={offset} x2="14.2" y2={offset}/>
                </g>
              ))}
              <rect x="-9.4" y="-9.4" width="18.8" height="18.8" rx="3.4"
                fill={isDarkTheme ? '#183324' : '#e6fff0'}/>
              <rect x="-4.4" y="-4.4" width="8.8" height="8.8" rx="1.6"
                fill={colors.lamp} stroke={colors.activeLamp} strokeWidth="1.4"/>
            </g>
          </motion.g>
        </g>

        {/* Right recessed panel: Human user bust silhouette */}
        <g transform={`translate(${BTN_RIGHT_A} 0)`}>
          {/* Gaussian neon green outer halo when Human approval button is active */}
          <motion.rect x="-29" y="-22.5" width="58" height="45" rx="10.5" fill="none"
            stroke={colors.lamp} strokeWidth="6.5" filter={`url(#${glowFilterId})`}
            style={{ opacity: humanHaloOpacity }}/>
          {/* Recessed panel body */}
          <rect x="-28" y="-21.5" width="56" height="43" rx="9.5" fill={`url(#${panelGradId})`}
            stroke={colors.panelStroke} strokeWidth="1.8"/>
          {/* Subtle inner bevel rim */}
          <rect x="-26" y="-19.5" width="52" height="39" rx="7.8" fill="none"
            stroke={colors.panelInset} strokeOpacity={isDarkTheme ? '.32' : '.85'} strokeWidth="1"/>
          {/* Soft neon green inner wash when active */}
          <motion.rect x="-27" y="-20.5" width="54" height="41" rx="8.5" fill={colors.lamp}
            style={{ opacity: humanTintOpacity }}/>
          {/* Crisp neon green active border */}
          <motion.rect x="-28" y="-21.5" width="56" height="43" rx="9.5" fill="none"
            stroke={colors.activeLamp} strokeWidth="2.4" style={{ opacity: humanGlow }}/>

          {/* Idle Human user bust silhouette */}
          <g fill={colors.humanIconIdle}>
            <circle cx="0" cy="-6.4" r="5.6"/>
            <path d="M-11.2 11.4C-11.2 4.5 -6.5 1.8 0 1.8C6.5 1.8 11.2 4.5 11.2 11.4Q11.2 13.4 9.2 13.4H-9.2Q-11.2 13.4 -11.2 11.4Z"/>
          </g>

          {/* Active neon green Human bust approval overlay */}
          <motion.g style={{ opacity: humanGlow }}>
            <g fill={colors.lamp} filter={`url(#${glowFilterId})`} opacity=".55">
              <circle cx="0" cy="-6.4" r="6.2"/>
              <path d="M-11.6 11.4C-11.6 4.2 -6.8 1.5 0 1.5C6.8 1.5 11.6 4.2 11.6 11.4Q11.6 13.6 9.4 13.6H-9.4Q-11.6 13.6 -11.6 11.4Z"/>
            </g>
            <g fill={colors.lamp} stroke={colors.activeLamp} strokeWidth="1.2" strokeLinejoin="round">
              <circle cx="0" cy="-6.4" r="5.6"/>
              <path d="M-11.2 11.4C-11.2 4.5 -6.5 1.8 0 1.8C6.5 1.8 11.2 4.5 11.2 11.4Q11.2 13.4 9.2 13.4H-9.2Q-11.2 13.4 -11.2 11.4Z"/>
            </g>
          </motion.g>
        </g>
      </g>

      {/* Top deck: Left recessed well + light silver/slate 3D AI pill button */}
      <g>
        {/* Soft neon green well halo when AI button depresses */}
        <motion.path d={leftWellLoop} fill="none" stroke={colors.lamp} strokeWidth="6"
          filter={`url(#${glowFilterId})`} style={{ opacity: aiHaloOpacity }}/>
        {/* Recessed button well */}
        <path d={leftWellLoop} fill={colors.wellFill} stroke={colors.wellStroke} strokeWidth="1.7"/>
        <path d={leftWellInner} fill="none" stroke={colors.wellInner} strokeWidth="1.2" opacity=".75"/>
        <motion.path d={leftWellLoop} fill="none" stroke={colors.activeLamp} strokeWidth="2.2"
          style={{ opacity: aiGlow }}/>

        {/* Depressible 3D AI pill button, clipped to emerge cleanly from its recessed well */}
        <g clipPath={`url(#${leftWellClipId})`}>
          <motion.g style={{ transform: aiBtnTransform }}>
            <RoundedBox aC={BTN_LEFT_A} bC={0} ha={BTN_HA} hb={BTN_HB} c0={BTN_C0} c1={BTN_C1} r={BTN_R}
              top={`url(#${aiBtnTopId})`} left={`url(#${aiBtnLeftId})`} right={`url(#${aiBtnRightId})`}
              outline={colors.outline} strokeWidth={1.9} rimHighlight={rimHighlight}/>
            {/* Subtle top cap contour */}
            <path d={leftBtnCapRim} fill="none" stroke={colors.aiBtnCapRing} strokeWidth="1.15" opacity=".7"/>
            {/* Active neon green rim accent on pressed AI button */}
            <motion.path d={leftBtnOuterRim} fill="none" stroke={colors.activeLamp} strokeWidth="2"
              style={{ opacity: aiGlow }}/>
          </motion.g>
        </g>
      </g>

      {/* Top deck: Right recessed well + dark charcoal #343B44 3D Human pill button */}
      <g>
        {/* Soft neon green approval halo around the right well */}
        <motion.path d={rightWellLoop} fill="none" stroke={colors.lamp} strokeWidth="6.5"
          filter={`url(#${glowFilterId})`} style={{ opacity: humanHaloOpacity }}/>
        {/* Recessed button well */}
        <path d={rightWellLoop} fill={colors.wellFill} stroke={colors.wellStroke} strokeWidth="1.7"/>
        <path d={rightWellInner} fill="none" stroke={colors.wellInner} strokeWidth="1.2" opacity=".75"/>
        <motion.path d={rightWellLoop} fill="none" stroke={colors.activeLamp} strokeWidth="2.4"
          style={{ opacity: humanGlow }}/>

        {/* Depressible 3D dark charcoal Human approval pill button */}
        <g clipPath={`url(#${rightWellClipId})`}>
          <motion.g style={{ transform: humanBtnTransform }}>
            <RoundedBox aC={BTN_RIGHT_A} bC={0} ha={BTN_HA} hb={BTN_HB} c0={BTN_C0} c1={BTN_C1} r={BTN_R}
              top={`url(#${humanBtnTopId})`} left={`url(#${humanBtnLeftId})`} right={`url(#${humanBtnRightId})`}
              outline={colors.outline} strokeWidth={1.9} rimHighlight={colors.humanBtnBevel}/>
            {/* Subtle specular top cap contour */}
            <path d={rightBtnCapRim} fill="none" stroke={colors.humanBtnBevel} strokeWidth="1.15" opacity=".42"/>
            {/* Bright neon green approval rim & glow on pressed charcoal button */}
            <motion.path d={rightBtnOuterRim} fill="none" stroke={colors.lamp} strokeWidth="4.8"
              filter={`url(#${glowFilterId})`} style={{ opacity: humanHaloOpacity }}/>
            <motion.path d={rightBtnOuterRim} fill="none" stroke={colors.activeLamp} strokeWidth="2.3"
              style={{ opacity: humanGlow }}/>
          </motion.g>
        </g>
      </g>
    </motion.g>
  </svg>
}
