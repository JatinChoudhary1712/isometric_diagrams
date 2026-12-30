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

const light = {
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#686f79'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#565d67',
  trayTop: '#ffffff',
  trayTopLo: '#eff2f6',
  trayLeft: '#f2f4f7',
  trayRight: '#dce0e6',
  trayInset: '#d5dae1',
  bracketFront: '#f8f9fb',
  bracketFrontLo: '#e4e8ee',
  bracketSide: '#d7dce3',
  bracketSideLo: '#c0c7d1',
  axle: '#bfc6d0',
  axleHi: '#eef1f5',
  rimHighlight: '#ffffff',
  knobBody: '#3d444e',
  knobFace: '#525a66',
  knobGroove: '#dce1e8',
  cardLight: '#ffffff',
  cardShade: '#eef1f5',
  dnsBg: '#414954',
  dnsBgLo: '#2f353e',
  dnsEdge: '#2d333b',
  dnsCard: '#f4f6f8',
  dnsInk: '#4e5662',
  dnsGlobe: '#e2e6ec',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  trayTop: '#404349',
  trayTopLo: '#32353a',
  trayLeft: '#303030',
  trayRight: '#242424',
  trayInset: '#585858',
  bracketFront: '#40434a',
  bracketFrontLo: '#303339',
  bracketSide: '#2b2e34',
  bracketSideLo: '#1f2227',
  axle: '#686e77',
  axleHi: '#9aa2ae',
  rimHighlight: '#6b727d',
  knobBody: '#1e2228',
  knobFace: '#363c46',
  knobGroove: '#cfd5de',
  cardLight: '#42474f',
  cardShade: '#31353c',
  dnsBg: '#242931',
  dnsBgLo: '#161a20',
  dnsEdge: '#0f1216',
  dnsCard: '#e7ebf0',
  dnsInk: '#39404a',
  dnsGlobe: '#e6eaef',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, inset, strokeWidth = 1.95 }: {
  aC: number, bC: number, ha: number, hb: number, c0: number, c1: number, r: number,
  top: string, left: string, right: string, outline: string, inset?: string, strokeWidth?: number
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
    {inset && <path fill="none" stroke={inset} strokeWidth="1.2" d={buildTopLoop(4, 4, Math.max(2, r - 3), c1)}/>}
  </g>
}

// Axle sits along a from -aBracket to +aBracket at b = 0, c = cAxle
const aBracket = 78
const cAxle = 78
const rInner = 14
const rOuter = 94
const cardHalfW = 64

function buildCardPath(deg: number, lift = 0, hasTab = false) {
  const rad = deg * Math.PI / 180
  const s = Math.sin(rad)
  const c = Math.cos(rad)
  const r0 = rInner - 2
  const r1 = rOuter + lift
  const cr = 9
  const P = (a: number, r: number) => pt(a, r * s, cAxle + r * c)

  if (!hasTab) {
    return `M${P(-cardHalfW, r0)}L${P(-cardHalfW, r1 - cr)}Q${P(-cardHalfW, r1)} ${P(-cardHalfW + cr, r1)}
      L${P(cardHalfW - cr, r1)}Q${P(cardHalfW, r1)} ${P(cardHalfW, r1 - cr)}
      L${P(cardHalfW, r0)}Z`
  }

  const tH = 12
  return `M${P(-cardHalfW, r0)}L${P(-cardHalfW, r1 - cr)}Q${P(-cardHalfW, r1)} ${P(-cardHalfW + cr, r1)}
    L${P(-24, r1)}L${P(-17, r1 + tH)}L${P(11, r1 + tH)}L${P(18, r1)}
    L${P(cardHalfW - cr, r1)}Q${P(cardHalfW, r1)} ${P(cardHalfW, r1 - cr)}
    L${P(cardHalfW, r0)}Z`
}

function cardTransform(deg: number, lift = 0) {
  const rad = deg * Math.PI / 180
  const s = Math.sin(rad)
  const c = Math.cos(rad)
  const rMid = (rInner + rOuter) / 2 + lift * .7
  const [cx, cy] = proj(0, rMid * s, cAxle + rMid * c)
  return `matrix(1, ${slope}, ${(-s).toFixed(4)}, ${(s * slope + c).toFixed(4)}, ${cx.toFixed(2)}, ${cy.toFixed(2)})`
}

// Continuous C1-smooth wheel progression: 0 → 10 slots per cycle with matched entry/exit velocity.
// Wheel decelerates gently to a stop at slot 5 (DNS card upright at 0°), holds while DNS pops up & settles,
// then accelerates smoothly back into continuous rotation to slot 10 (≡ 0).
const totalSlots = 10
const dnsSlot = 5

function wheelSlots(p: number) {
  if (p < .34) {
    const t = p / .34
    return 5 * (1 - (1 - t) ** 2.2)
  }
  if (p < .66) return 5
  const t = (p - .66) / .34
  return 5 + 5 * (t ** 2.2)
}

// Maps continuous wheel position u ∈ [-5, +5] (where 0 = upright center, + = back stack, - = front stack)
// to a silky smooth physical Rolodex angle with natural fanning in both stacks and brisk pass-over at the top.
function slotToAngle(u: number) {
  // Smooth monotonic curve: dense fanned spacing in stacks, open reading gap across the top
  const sign = u < 0 ? -1 : 1
  const a = Math.abs(u)
  // a ∈ [0, 5] → deg ∈ [0, 118]
  const deg = 118 * (1 - (1 - Math.min(1, a / 5)) ** 1.45)
  return sign * deg
}

// Smooth pop-up lift strictly while the wheel rests at slot 5 (p ∈ [0.34, 0.66])
function dnsPopLift(p: number) {
  if (p < .34 || p > .66) return 0
  const t = (p - .34) / .32 // 0..1 across the hold window
  // Pure smooth cosine-bell with subtle elastic crest — zero kinks!
  const bell = Math.sin(t * Math.PI)
  return 18 * (bell ** .72)
}

// Wraps relative slot position into [-5, +5) continuously with zero jumps
function wrapSlot(val: number) {
  return ((((val + 5) % totalSlots) + totalSlots) % totalSlots) - 5
}

function DialKnob({ x, y, colors, progress }: {
  x: number, y: number, colors: Palette, progress: MotionValue<number>
}) {
  // Exact 1:1 mechanical lockstep with the Rolodex wheel (smoothly stops while DNS pops up!)
  const rotate = useTransform(progress, p => `rotate(${(wheelSlots(p) * 36 + 20).toFixed(1)}deg)`)
  return <g transform={`translate(${x} ${y}) matrix(1 ${-slope} 0 1 0 0)`}>
    <ellipse cx="-6" cy="0" rx="14" ry="18" fill={colors.knobBody}/>
    <ellipse cx="0" cy="0" rx="14" ry="18" fill={colors.knobFace}/>
    <ellipse cx="0" cy="0" rx="11.5" ry="15" fill="none" stroke={colors.rimHighlight} strokeWidth=".9" opacity=".28"/>
    <motion.g style={{ transform: rotate, transformOrigin: '0px 0px' }}>
      <line x1="-1.5" y1="-11" x2="1.5" y2="11" stroke={colors.knobGroove} strokeWidth="4" strokeLinecap="round"/>
    </motion.g>
  </g>
}

function BracketArch({ a, colors, progress, frontFill, sideFill }: {
  a: number, colors: Palette, progress?: MotionValue<number>, frontFill: string, sideFill: string
}) {
  const halfB = 22
  const rTop = 22
  const cBot = 18
  const cTop = cAxle + 4
  const thickness = 11

  const face = (plane: number) =>
    `M${pt(plane, -halfB, cBot)}L${pt(plane, -halfB, cTop)}
     Q${pt(plane, -halfB, cTop + rTop * 1.15)} ${pt(plane, 0, cTop + rTop * 1.15)}
     Q${pt(plane, halfB, cTop + rTop * 1.15)} ${pt(plane, halfB, cTop)}
     L${pt(plane, halfB, cBot)}Z`

  const side =
    `M${pt(a - thickness, -halfB, cBot)}L${pt(a, -halfB, cBot)}
     L${pt(a, -halfB, cTop)}L${pt(a - thickness, -halfB, cTop)}Z`

  const innerBevel =
    `M${pt(a, -halfB + 3.5, cBot + 4)}L${pt(a, -halfB + 3.5, cTop)}
     Q${pt(a, -halfB + 3.5, cTop + rTop * .98)} ${pt(a, 0, cTop + rTop * .98)}
     Q${pt(a, halfB - 3.5, cTop + rTop * .98)} ${pt(a, halfB - 3.5, cTop)}`

  const [kx, ky] = proj(a + 6, 0, cAxle)

  return <g stroke={colors.outline} strokeWidth="2" strokeLinejoin="round">
    <path fill={sideFill} d={side}/>
    <path fill={frontFill} d={face(a)}/>
    <path fill="none" stroke={colors.rimHighlight} strokeWidth="1.15" strokeLinecap="round" opacity=".5" d={innerBevel}/>
    {progress && <DialKnob x={kx} y={ky} colors={colors} progress={progress}/>}
  </g>
}

// Single white card on a fixed depth-sorted slot that glides continuously from `baseSlot` → `baseSlot - 1`.
// Because every slot ends at the exact position the next slot starts, the 1-slot wrap is 100% invisible and butter-smooth.
function ContinuousWhiteCard({ baseSlot, progress, colors }: {
  baseSlot: number, progress: MotionValue<number>, colors: Palette
}) {
  const pathD = useTransform(progress, p => {
    const frac = wheelSlots(p) % 1
    const u = baseSlot - frac
    return buildCardPath(slotToAngle(u))
  })
  const shadeOpacity = useTransform(progress, p => {
    const frac = wheelSlots(p) % 1
    const deg = slotToAngle(baseSlot - frac)
    return deg >= 0 ? 0 : Math.min(1, -deg / 62)
  })
  const opacity = useTransform(progress, p => {
    const w = wheelSlots(p)
    const frac = w % 1
    const u = baseSlot - frac
    // Hide the white slot currently occupied by the dark DNS card so they never double-draw
    const dnsU = wrapSlot(dnsSlot - w)
    if (Math.abs(u - dnsU) < .45) return 0
    const abs = Math.abs(u)
    if (abs > 4.35) return Math.max(0, 1 - (abs - 4.35) / .65)
    return 1
  })
  return <motion.g style={{ opacity }}>
    <motion.path d={pathD} fill={colors.cardLight} stroke={colors.outline} strokeWidth="1.75" strokeLinejoin="round"/>
    <motion.path d={pathD} fill={colors.cardShade} stroke={colors.outline} strokeWidth="1.75" strokeLinejoin="round" style={{ opacity: shadeOpacity }}/>
  </motion.g>
}

function DnsWheelCard({ band, progress, colors, cardFill, glowFilterId }: {
  band: 'back' | 'front' | 'top', progress: MotionValue<number>, colors: Palette, cardFill: string, glowFilterId: string
}) {
  const pathD = useTransform(progress, p => {
    const u = wrapSlot(dnsSlot - wheelSlots(p))
    return buildCardPath(slotToAngle(u), dnsPopLift(p), true)
  })
  const artTransform = useTransform(progress, p => {
    const u = wrapSlot(dnsSlot - wheelSlots(p))
    return cardTransform(slotToAngle(u), dnsPopLift(p))
  })
  const artOpacity = useTransform(progress, p => {
    const deg = slotToAngle(wrapSlot(dnsSlot - wheelSlots(p)))
    if (deg > 28) return Math.max(0, 1 - (deg - 28) / 22)
    if (deg < -28) return Math.max(0, 1 - (-28 - deg) / 20)
    return 1
  })
  const opacity = useTransform(progress, p => {
    const u = wrapSlot(dnsSlot - wheelSlots(p))
    const inBand = band === 'back' ? u > 1 : band === 'front' ? u < -1 : Math.abs(u) <= 1
    if (!inBand) return 0
    const abs = Math.abs(u)
    if (abs > 4.35) return Math.max(0, 1 - (abs - 4.35) / .65)
    return 1
  })
  const ledOpacity = useTransform(progress, p => {
    if (p < .35 || p > .65) return 0
    return Math.sin(((p - .35) / .30) * Math.PI)
  })
  const ledHaloOpacity = useTransform(ledOpacity, v => v * .55)

  return <motion.g style={{ opacity }}>
    <motion.path d={pathD} fill={cardFill} stroke={colors.dnsEdge} strokeWidth="2" strokeLinejoin="round"/>
    <motion.g style={{ transform: artTransform, opacity: artOpacity }}>
      <g transform="translate(-31 0)" fill="none" stroke={colors.dnsGlobe} strokeWidth="2.4">
        <circle r="19"/>
        <ellipse rx="9.5" ry="19"/>
        <line x1="-19" y1="0" x2="19" y2="0"/>
        <line x1="-16.5" y1="-9" x2="16.5" y2="-9"/>
        <line x1="-16.5" y1="9" x2="16.5" y2="9"/>
      </g>
      <g transform="translate(21 0)">
        <rect x="-25" y="-15.5" width="52" height="34" rx="5" fill={colors.shadow} opacity=".22"/>
        <rect x="-26" y="-17" width="52" height="34" rx="5" fill={colors.dnsCard}/>
        <rect x="-18" y="-8" width="32" height="5" rx="2.5" fill={colors.dnsInk}/>
        <rect x="-18" y="3" width="22" height="5" rx="2.5" fill={colors.dnsInk} opacity=".75"/>
        <circle cx="16" cy="5.5" r="3.2" fill={colors.lamp} opacity=".45"/>
        <motion.circle cx="16" cy="5.5" r="6.8" fill={colors.activeLamp} filter={`url(#${glowFilterId})`}
          style={{ opacity: ledHaloOpacity }}/>
        <motion.circle cx="16" cy="5.5" r="3.5" fill={colors.activeLamp} style={{ opacity: ledOpacity }}/>
      </g>
    </motion.g>
  </motion.g>
}

// Strictly ordered back-to-front so painter's order is guaranteed exact on every frame.
const backSlots = [5, 4, 3, 2]
const frontSlots = [-4, -3, -2, -1]
const topSlots = [1, 0]
const cycleDuration = 5400

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.75 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type DnsRecordsProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function DnsRecords({ theme = 'system', paused = false, style, ...props }: DnsRecordsProps) {
  const uid = useId().replace(/:/g, '')
  const trayTopGradId = `dns-tray-top-${uid}`
  const bracketFrontGradId = `dns-bracket-front-${uid}`
  const bracketSideGradId = `dns-bracket-side-${uid}`
  const dnsCardGradId = `dns-card-bg-${uid}`
  const glowFilterId = `dns-glow-${uid}`

  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start mid-pop so the DNS globe card stands clearly visible on first render
  const progress = useMotionValue(.50)
  const hovering = useMotionValue(0)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric DNS records Rolodex with smooth continuous card flip"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={trayTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.trayTop}/>
        <stop offset="100%" stopColor={colors.trayTopLo}/>
      </linearGradient>
      <linearGradient id={bracketFrontGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.bracketFront}/>
        <stop offset="100%" stopColor={colors.bracketFrontLo}/>
      </linearGradient>
      <linearGradient id={bracketSideGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.bracketSide}/>
        <stop offset="100%" stopColor={colors.bracketSideLo}/>
      </linearGradient>
      <linearGradient id={dnsCardGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.dnsBg}/>
        <stop offset="100%" stopColor={colors.dnsBgLo}/>
      </linearGradient>
      <filter id={glowFilterId} x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="2.5" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="dns-records-art" transform="translate(330 388)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Layered soft ambient + grounded contact shadow beneath the Rolodex stand */}
      <path fill={colors.shadow} opacity=".05"
        d={`M${pt(-100, -70, 0)}L${pt(102, -70, 0)}L${pt(104, 70, 0)}L${pt(-100, 70, 0)}Z`}/>
      <path fill={colors.shadow} opacity=".09"
        d={`M${pt(-93, -63, 0)}L${pt(95, -63, 0)}L${pt(97, 63, 0)}L${pt(-93, 63, 0)}Z`}/>
      {/* Rolodex stand tray with directional top gradient */}
      <RoundedBox aC={0} bC={0} ha={90} hb={58} c0={0} c1={18} r={14}
        top={`url(#${trayTopGradId})`} left={colors.trayLeft} right={colors.trayRight}
        outline={colors.outline} inset={colors.trayInset} strokeWidth={2}/>
      {/* Left (rear) vertical arch bracket */}
      <BracketArch a={-aBracket + 6} colors={colors} frontFill={`url(#${bracketFrontGradId})`} sideFill={`url(#${bracketSideGradId})`}/>
      {/* Back stack slots gliding continuously toward the top */}
      {backSlots.map(s => <ContinuousWhiteCard key={`b-${s}`} baseSlot={s} progress={progress} colors={colors}/>)}
      <DnsWheelCard band="back" progress={progress} colors={colors} cardFill={`url(#${dnsCardGradId})`} glowFilterId={glowFilterId}/>
      {/* Central horizontal axle connecting both brackets with specular sheen */}
      <path stroke={colors.outline} strokeWidth="14" strokeLinecap="round"
        d={`M${pt(-aBracket + 2, 0, cAxle)}L${pt(aBracket - 2, 0, cAxle)}`}/>
      <path stroke={colors.axle} strokeWidth="10" strokeLinecap="round"
        d={`M${pt(-aBracket + 2, 0, cAxle)}L${pt(aBracket - 2, 0, cAxle)}`}/>
      <path stroke={colors.axleHi} strokeWidth="2.4" strokeLinecap="round" opacity=".7"
        d={`M${pt(-aBracket + 4, 0, cAxle + 2.4)}L${pt(aBracket - 4, 0, cAxle + 2.4)}`}/>
      {/* Front stack slots gliding continuously downward */}
      {frontSlots.map(s => <ContinuousWhiteCard key={`f-${s}`} baseSlot={s} progress={progress} colors={colors}/>)}
      <DnsWheelCard band="front" progress={progress} colors={colors} cardFill={`url(#${dnsCardGradId})`} glowFilterId={glowFilterId}/>
      {/* Topmost active flip slots crossing 0° cleanly above both stacks */}
      {topSlots.map(s => <ContinuousWhiteCard key={`t-${s}`} baseSlot={s} progress={progress} colors={colors}/>)}
      <DnsWheelCard band="top" progress={progress} colors={colors} cardFill={`url(#${dnsCardGradId})`} glowFilterId={glowFilterId}/>
      {/* Right (foreground) vertical arch bracket with synchronized rotary dial knob */}
      <BracketArch a={aBracket + 4} colors={colors} progress={progress} frontFill={`url(#${bracketFrontGradId})`} sideFill={`url(#${bracketSideGradId})`}/>
    </motion.g>
  </svg>
}
