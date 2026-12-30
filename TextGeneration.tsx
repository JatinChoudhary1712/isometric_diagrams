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
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#343B44'],
  baseTopStops: ['#ffffff', '#f4f6f9'],
  pinstripe: '#c4cbd4',
  shadow: '#232933',
  outline: '#343B44',
  bevelLight: '#ffffff',
  tabletTopStops: ['#ffffff', '#f1f4f8'],
  tabletLeftStops: ['#f6f8fa', '#e5e9f0'],
  tabletRightStops: ['#e4e8ef', '#d0d6e0'],
  tabletInset: '#cfd5df',
  ghostSlot: '#e3e7ee',
  pillTopStops: ['#ffffff', '#eef2f6'],
  pillLeftStops: ['#f1f4f8', '#dde2ea'],
  pillRightStops: ['#dce1e9', '#c8cfd9'],
  pillAccentTopStops: ['#47505d', '#343B44'],
  pillAccentLeftStops: ['#38404b', '#2b313a'],
  pillAccentRightStops: ['#2b313a', '#20252c'],
  cursorTopStops: ['#4e5866', '#343B44'],
  cursorLeftStops: ['#3b434e', '#2c323b'],
  cursorRightStops: ['#2a3038', '#1e2229'],
  cursorRim: '#707b8c',
  lamp: '#00e65c',
  activeLamp: '#39ff14',
  lampCore: '#e6ffef'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#c4cbd6'],
  baseTopStops: ['#35383e', '#2a2d32'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#c4cbd6',
  bevelLight: '#7a8394',
  tabletTopStops: ['#424751', '#343941'],
  tabletLeftStops: ['#343840', '#272a31'],
  tabletRightStops: ['#272a31', '#1c1f25'],
  tabletInset: '#555d6b',
  ghostSlot: '#2c313a',
  pillTopStops: ['#606876', '#4c5360'],
  pillLeftStops: ['#4a515e', '#3a404b'],
  pillRightStops: ['#383e48', '#292e36'],
  pillAccentTopStops: ['#333942', '#262b33'],
  pillAccentLeftStops: ['#282d35', '#1d2128'],
  pillAccentRightStops: ['#1e2229', '#14171c'],
  cursorTopStops: ['#3d4552', '#2b313b'],
  cursorLeftStops: ['#2d333d', '#20252d'],
  cursorRightStops: ['#20252d', '#15181e'],
  cursorRim: '#7a8699',
  lamp: '#00ff66',
  activeLamp: '#66ff99',
  lampCore: '#eafff2'
}

type Palette = typeof light

type TgDefs = {
  baseTop: string
  tabletTop: string
  tabletLeft: string
  tabletRight: string
  pillTop: string
  pillLeft: string
  pillRight: string
  pillAccentTop: string
  pillAccentLeft: string
  pillAccentRight: string
  cursorTop: string
  cursorLeft: string
  cursorRight: string
  shadowBlur: string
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

  return <g stroke={outline} strokeWidth="2.2" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={topFill} d={topLoop}/>
    <path transform="scale(.982)" fill="none" stroke={rimHighlight} strokeWidth="1.2" opacity={isDark ? .4 : .85} d={topLoop}/>
    <path transform="scale(.945)" fill="none" stroke={pinstripe} strokeWidth="1.5" d={topLoop}/>
  </g>
}

// Rounded isometric prism with exact de Casteljau midpoint splits.
function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, inset, bevel, bevelOpacity = .8, strokeWidth = 2.05 }: {
  aC: number, bC: number, ha: number, hb: number, c0: number, c1: number, r: number,
  top: string, left: string, right: string, outline: string, inset?: string, bevel?: string, bevelOpacity?: number, strokeWidth?: number
}) {
  const buildTopLoop = (padA: number, padB: number, rr: number, c: number) => {
    const a0 = aC - ha + padA
    const a1 = aC + ha - padA
    const b0 = bC - hb + padB
    const b1 = bC + hb - padB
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
    <path fill={top} d={buildTopLoop(0, 0, r, c1)}/>
    {bevel && <path fill="none" stroke={bevel} strokeWidth="1.15" opacity={bevelOpacity}
      d={buildTopLoop(1.4, 1.4, Math.max(1.5, r - 1.1), c1)}/>}
    {inset && <path fill="none" stroke={inset} strokeWidth="1.25"
      d={buildTopLoop(7, 7, Math.max(3, r - 5), c1)}/>}
  </g>
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)
const easeOut = (t: number) => 1 - (1 - t) ** 3

type TokenSpec = {
  id: string
  aC: number
  bC: number
  ha: number
  tStart: number
  tEnd: number
  accent?: boolean
}

// 11 raised 3D token pills arranged across 4 reading rows (back-to-front along b for exact painter order).
const tokens: TokenSpec[] = [
  // Row 0 (b = 54)
  { id: 'r0-0', aC: -49, bC: 54, ha: 25, tStart: .03, tEnd: .085 },
  { id: 'r0-1', aC: 14, bC: 54, ha: 28, tStart: .095, tEnd: .155 },
  { id: 'r0-2', aC: 63, bC: 54, ha: 11, tStart: .165, tEnd: .205, accent: true },
  // Row 1 (b = 20)
  { id: 'r1-0', aC: -57, bC: 20, ha: 17, tStart: .235, tEnd: .285 },
  { id: 'r1-1', aC: -6, bC: 20, ha: 24, tStart: .295, tEnd: .355, accent: true },
  { id: 'r1-2', aC: 51, bC: 20, ha: 23, tStart: .365, tEnd: .425 },
  // Row 2 (b = -14)
  { id: 'r2-0', aC: -45, bC: -14, ha: 29, tStart: .455, tEnd: .515 },
  { id: 'r2-1', aC: 14, bC: -14, ha: 20, tStart: .525, tEnd: .575 },
  { id: 'r2-2', aC: 59, bC: -14, ha: 15, tStart: .585, tEnd: .625, accent: true },
  // Row 3 (b = -48)
  { id: 'r3-0', aC: -51, bC: -48, ha: 23, tStart: .655, tEnd: .705 },
  { id: 'r3-1', aC: 3, bC: -48, ha: 21, tStart: .715, tEnd: .765 }
]

// Cursor waypoints synced with each token and carriage return between rows.
const cursorWaypoints: { t: number, a: number, b: number }[] = [
  { t: 0, a: -76, b: 54 },
  { t: .03, a: -74, b: 54 },
  { t: .085, a: -18, b: 54 },
  { t: .155, a: 48, b: 54 },
  { t: .205, a: 80, b: 54 },
  { t: .235, a: -76, b: 20 },
  { t: .285, a: -34, b: 20 },
  { t: .355, a: 24, b: 20 },
  { t: .425, a: 80, b: 20 },
  { t: .455, a: -76, b: -14 },
  { t: .515, a: -10, b: -14 },
  { t: .575, a: 40, b: -14 },
  { t: .625, a: 80, b: -14 },
  { t: .655, a: -76, b: -48 },
  { t: .705, a: -22, b: -48 },
  { t: .765, a: 36, b: -48 },
  { t: .90, a: 36, b: -48 },
  { t: 1, a: -76, b: 54 }
]

function sampleCursorPos(p: number): Point {
  for (let i = 0; i < cursorWaypoints.length - 1; i++) {
    const w0 = cursorWaypoints[i]
    const w1 = cursorWaypoints[i + 1]
    if (p <= w1.t) {
      const k = easeInOut((p - w0.t) / Math.max(.0001, w1.t - w0.t))
      return [w0.a + (w1.a - w0.a) * k, w0.b + (w1.b - w0.b) * k]
    }
  }
  return [-76, 54]
}

// Pulse peaks when the cursor finishes typing a token or blinks gently while parked.
function sampleCursorPulse(p: number) {
  for (const tok of tokens) {
    if (p >= tok.tStart && p <= tok.tEnd + .04) {
      const mid = (tok.tStart + tok.tEnd) / 2
      const half = (tok.tEnd + .04 - tok.tStart) / 2
      return Math.max(0, 1 - Math.abs(p - mid) / half)
    }
  }
  if (p > .77 && p < .90) {
    return .35 + .65 * Math.pow(Math.sin(((p - .77) / .13) * Math.PI * 2), 2)
  }
  return .15
}

function TokenPill({ token, progress, colors, defs }: {
  token: TokenSpec, progress: MotionValue<number>, colors: Palette, defs: TgDefs
}) {
  const { aC, bC, ha, tStart, tEnd, accent } = token
  const hb = 7.5
  const c0 = 16
  const c1 = 26.5
  const r = 5.5

  const reveal = useTransform(progress, p => {
    if (p < tStart) return 0
    if (p < tEnd) return easeOut((p - tStart) / (tEnd - tStart))
    if (p < .88) return 1
    if (p < .96) return 1 - easeInOut((p - .88) / .08)
    return 0
  })

  const liftTransform = useTransform(reveal, v => `matrix(1, 0, 0, 1, 0, ${((1 - v) * 6).toFixed(2)})`)

  // Crisp neon green flash as the token materializes.
  const flash = useTransform(progress, p => {
    const peak = tEnd
    const span = .07
    if (p < tStart || p > peak + span) return 0
    if (p < peak) return easeOut((p - tStart) / Math.max(.001, peak - tStart))
    return 1 - easeInOut((p - peak) / span)
  })

  const pillTopLoop = `M${pt(aC - ha + r, bC - hb, c1)}L${pt(aC + ha - r, bC - hb, c1)}
    Q${pt(aC + ha, bC - hb, c1)} ${pt(aC + ha, bC - hb + r, c1)}
    L${pt(aC + ha, bC + hb - r, c1)}Q${pt(aC + ha, bC + hb, c1)} ${pt(aC + ha - r, bC + hb, c1)}
    L${pt(aC - ha + r, bC + hb, c1)}Q${pt(aC - ha, bC + hb, c1)} ${pt(aC - ha, bC + hb - r, c1)}
    L${pt(aC - ha, bC - hb + r, c1)}Q${pt(aC - ha, bC - hb, c1)} ${pt(aC - ha + r, bC - hb, c1)}Z`

  return <g>
    {/* Subtle recessed ghost slot on the tablet face */}
    <path fill={colors.ghostSlot} opacity={defs.isDark ? .45 : .65}
      d={boxFace(aC - ha + 1, bC - hb + 1, c0, aC + ha - 1, bC - hb + 1, c0, aC + ha - 1, bC + hb - 1, c0, aC - ha + 1, bC + hb - 1, c0)}/>
    <motion.g style={{ opacity: reveal, transform: liftTransform }}>
      {/* Soft contact shadow beneath raised token pill */}
      <path fill={colors.shadow} opacity={defs.isDark ? .32 : .1}
        d={boxFace(aC - ha - 1, bC - hb - 1, c0, aC + ha + 2.5, bC - hb - 1, c0, aC + ha + 3, bC + hb + 2, c0, aC - ha - 1, bC + hb + 2, c0)}/>
      <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={c0} c1={c1} r={r}
        top={accent ? defs.pillAccentTop : defs.pillTop}
        left={accent ? defs.pillAccentLeft : defs.pillLeft}
        right={accent ? defs.pillAccentRight : defs.pillRight}
        outline={colors.outline}
        bevel={accent ? colors.cursorRim : colors.bevelLight}
        bevelOpacity={accent ? .55 : (defs.isDark ? .4 : .88)}
        strokeWidth={1.75}/>
      {/* Neon green generation pulse along newly typed token */}
      <motion.g style={{ opacity: flash }}>
        <path d={pillTopLoop} fill={colors.lamp} fillOpacity=".26" stroke={colors.activeLamp} strokeWidth="2.8"
          filter={`url(#${defs.glow})`}/>
        <path d={pillTopLoop} fill="none" stroke={colors.activeLamp} strokeWidth="1.6"/>
      </motion.g>
    </motion.g>
  </g>
}

function IBeamCursor({ progress, colors, defs }: {
  progress: MotionValue<number>, colors: Palette, defs: TgDefs
}) {
  const transform = useTransform(progress, p => {
    const [a, b] = sampleCursorPos(p)
    const [x, y] = proj(a, b, 0)
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })
  const pulse = useTransform(progress, sampleCursorPulse)

  const hb = 4.5
  const footHa = 13.5
  const stemHa = 4.5
  const cBase = 16
  const cFootTop = 26
  const cStemTop = 104
  const cTop = 114

  return <motion.g style={{ transform }}>
    {/* Soft blurred contact shadow on tablet surface beneath cursor foot */}
    <ellipse cx={proj(2, 0, cBase)[0]} cy={proj(2, 0, cBase)[1] + 2} rx="18" ry="8.5"
      fill={colors.shadow} opacity={defs.isDark ? .44 : .22} filter={`url(#${defs.shadowBlur})`}/>
    {/* Bottom serif foot */}
    <RoundedBox aC={0} bC={0} ha={footHa} hb={hb} c0={cBase} c1={cFootTop} r={2.2}
      top={defs.cursorTop} left={defs.cursorLeft} right={defs.cursorRight}
      outline={colors.outline} bevel={colors.cursorRim} bevelOpacity={.55} strokeWidth={1.9}/>
    {/* Tall vertical I-beam stem */}
    <RoundedBox aC={0} bC={0} ha={stemHa} hb={hb} c0={cFootTop} c1={cStemTop} r={1.8}
      top={defs.cursorTop} left={defs.cursorLeft} right={defs.cursorRight}
      outline={colors.outline} strokeWidth={1.9}/>
    {/* Top serif crossbar */}
    <RoundedBox aC={0} bC={0} ha={footHa} hb={hb} c0={cStemTop} c1={cTop} r={2.2}
      top={defs.cursorTop} left={defs.cursorLeft} right={defs.cursorRight}
      outline={colors.outline} bevel={colors.cursorRim} bevelOpacity={.65} strokeWidth={1.9}/>
    {/* Neon green active energy pulse on cursor stem & top serif */}
    <motion.g style={{ opacity: pulse }} strokeLinecap="round">
      <line x1={proj(0, -hb, cFootTop + 6)[0]} y1={proj(0, -hb, cFootTop + 6)[1]}
        x2={proj(0, -hb, cStemTop - 6)[0]} y2={proj(0, -hb, cStemTop - 6)[1]}
        stroke={colors.lamp} strokeWidth="5.2" opacity={defs.isDark ? '.82' : '.68'} filter={`url(#${defs.glow})`}/>
      <line x1={proj(0, -hb, cFootTop + 6)[0]} y1={proj(0, -hb, cFootTop + 6)[1]}
        x2={proj(0, -hb, cStemTop - 6)[0]} y2={proj(0, -hb, cStemTop - 6)[1]}
        stroke={colors.activeLamp} strokeWidth="2.4"/>
      <line x1={proj(0, -hb, cFootTop + 10)[0]} y1={proj(0, -hb, cFootTop + 10)[1]}
        x2={proj(0, -hb, cStemTop - 10)[0]} y2={proj(0, -hb, cStemTop - 10)[1]}
        stroke={colors.lampCore} strokeWidth="1" opacity=".88"/>
      {/* Subtle neon top-serif cap indicator */}
      <path fill={colors.activeLamp} opacity={defs.isDark ? '.8' : '.68'} filter={`url(#${defs.glow})`}
        d={boxFace(-footHa + 3, -2, cTop + .4, footHa - 3, -2, cTop + .4, footHa - 3, 2, cTop + .4, -footHa + 3, 2, cTop + .4)}/>
      <path fill={colors.activeLamp}
        d={boxFace(-footHa + 3.5, -1.4, cTop + .4, footHa - 3.5, -1.4, cTop + .4, footHa - 3.5, 1.4, cTop + .4, -footHa + 3.5, 1.4, cTop + .4)}/>
    </motion.g>
  </motion.g>
}

const cycleDuration = 5000

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.55 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type TextGenerationProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function TextGeneration({ theme = 'system', paused = false, style, ...props }: TextGenerationProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const isDark = colors === dark
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  const progress = useMotionValue(.56)
  const hovering = useMotionValue(0)

  const baseTopId = `tg-base-top-${uid}`
  const tabTopId = `tg-tab-top-${uid}`
  const tabLeftId = `tg-tab-left-${uid}`
  const tabRightId = `tg-tab-right-${uid}`
  const pillTopId = `tg-pill-top-${uid}`
  const pillLeftId = `tg-pill-left-${uid}`
  const pillRightId = `tg-pill-right-${uid}`
  const pillAccTopId = `tg-pacc-top-${uid}`
  const pillAccLeftId = `tg-pacc-left-${uid}`
  const pillAccRightId = `tg-pacc-right-${uid}`
  const curTopId = `tg-cur-top-${uid}`
  const curLeftId = `tg-cur-left-${uid}`
  const curRightId = `tg-cur-right-${uid}`
  const shadowBlurId = `tg-sblur-${uid}`
  const glowId = `tg-glow-${uid}`

  const defs: TgDefs = {
    baseTop: `url(#${baseTopId})`,
    tabletTop: `url(#${tabTopId})`,
    tabletLeft: `url(#${tabLeftId})`,
    tabletRight: `url(#${tabRightId})`,
    pillTop: `url(#${pillTopId})`,
    pillLeft: `url(#${pillLeftId})`,
    pillRight: `url(#${pillRightId})`,
    pillAccentTop: `url(#${pillAccTopId})`,
    pillAccentLeft: `url(#${pillAccLeftId})`,
    pillAccentRight: `url(#${pillAccRightId})`,
    cursorTop: `url(#${curTopId})`,
    cursorLeft: `url(#${curLeftId})`,
    cursorRight: `url(#${curRightId})`,
    shadowBlur: shadowBlurId,
    glow: glowId,
    isDark
  }

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric text generation tablet with animated token pills and 3D I-beam cursor"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTopStops[0]}/>
        <stop offset="100%" stopColor={colors.baseTopStops[1]}/>
      </linearGradient>
      <linearGradient id={tabTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.tabletTopStops[0]}/>
        <stop offset="100%" stopColor={colors.tabletTopStops[1]}/>
      </linearGradient>
      <linearGradient id={tabLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.tabletLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.tabletLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={tabRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.tabletRightStops[0]}/>
        <stop offset="100%" stopColor={colors.tabletRightStops[1]}/>
      </linearGradient>
      <linearGradient id={pillTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.pillTopStops[0]}/>
        <stop offset="100%" stopColor={colors.pillTopStops[1]}/>
      </linearGradient>
      <linearGradient id={pillLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.pillLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.pillLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={pillRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.pillRightStops[0]}/>
        <stop offset="100%" stopColor={colors.pillRightStops[1]}/>
      </linearGradient>
      <linearGradient id={pillAccTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.pillAccentTopStops[0]}/>
        <stop offset="100%" stopColor={colors.pillAccentTopStops[1]}/>
      </linearGradient>
      <linearGradient id={pillAccLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.pillAccentLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.pillAccentLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={pillAccRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.pillAccentRightStops[0]}/>
        <stop offset="100%" stopColor={colors.pillAccentRightStops[1]}/>
      </linearGradient>
      <linearGradient id={curTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.cursorTopStops[0]}/>
        <stop offset="100%" stopColor={colors.cursorTopStops[1]}/>
      </linearGradient>
      <linearGradient id={curLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.cursorLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.cursorLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={curRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.cursorRightStops[0]}/>
        <stop offset="100%" stopColor={colors.cursorRightStops[1]}/>
      </linearGradient>
      <filter id={shadowBlurId} x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="4.5"/>
      </filter>
      <filter id={glowId} x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="3.6"/>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="text-generation-art" transform="translate(330 368)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}
        topFill={defs.baseTop} rimHighlight={colors.bevelLight} isDark={isDark}/>

      {/* Multi-layered blurred contact shadow under the document tablet */}
      <path fill={colors.shadow} opacity={isDark ? .28 : .08} filter={`url(#${shadowBlurId})`}
        d={boxFace(-108, -108, 0, 112, -108, 0, 114, 110, 0, -108, 110, 0)}/>
      <path fill={colors.shadow} opacity={isDark ? .34 : .11}
        d={boxFace(-102, -102, 0, 105, -102, 0, 106, 104, 0, -102, 104, 0)}/>

      {/* Raised rounded isometric document tablet */}
      <RoundedBox aC={0} bC={0} ha={100} hb={100} c0={0} c1={16} r={16}
        top={defs.tabletTop} left={defs.tabletLeft} right={defs.tabletRight}
        outline={colors.outline} inset={colors.tabletInset}
        bevel={colors.bevelLight} bevelOpacity={isDark ? .42 : .9} strokeWidth={2.1}/>

      {/* Sequential 3D token/word pills generated across 4 rows */}
      {tokens.map(token => (
        <TokenPill key={token.id} token={token} progress={progress} colors={colors} defs={defs}/>
      ))}

      {/* Tall 3D extruded dark charcoal I-beam text cursor gliding ahead of generated tokens */}
      <IBeamCursor progress={progress} colors={colors} defs={defs}/>
    </motion.g>
  </svg>
}
