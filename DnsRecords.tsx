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

const light = {
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#686f79'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#565d67',
  trayTop: '#ffffff',
  trayLeft: '#f2f4f7',
  trayRight: '#dce0e6',
  trayInset: '#d5dae1',
  bracketFront: '#f6f7f9',
  bracketSide: '#d7dce3',
  axle: '#bfc6d0',
  knobBody: '#3d444e',
  knobFace: '#525a66',
  knobGroove: '#dce1e8',
  cardLight: '#ffffff',
  cardShade: '#f1f3f6',
  dnsBg: '#3b424c',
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
  trayTop: '#3d3d3d',
  trayLeft: '#303030',
  trayRight: '#242424',
  trayInset: '#585858',
  bracketFront: '#3b3b3b',
  bracketSide: '#252525',
  axle: '#686e77',
  knobBody: '#1e2228',
  knobFace: '#363c46',
  knobGroove: '#cfd5de',
  cardLight: '#40444b',
  cardShade: '#31353b',
  dnsBg: '#1c2026',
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

// Helper returning a rounded index card path projected at angle θ (0 = straight up, - = front, + = back)
function buildCardPath(deg: number, lift = 0, hasTab = false) {
  const rad = deg * Math.PI / 180
  const s = Math.sin(rad)
  const c = Math.cos(rad)
  const r0 = rInner + lift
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

// Exact affine transform placing 2D artwork flush on a card tilted at angle θ
function cardTransform(deg: number, lift = 0) {
  const rad = deg * Math.PI / 180
  const s = Math.sin(rad)
  const c = Math.cos(rad)
  const rMid = (rInner + rOuter) / 2 + lift
  const [cx, cy] = proj(0, rMid * s, cAxle + rMid * c)
  return `matrix(1, ${slope}, ${(-s).toFixed(4)}, ${(s * slope + c).toFixed(4)}, ${cx.toFixed(2)}, ${cy.toFixed(2)})`
}

const easeOutBack = (t: number) => {
  const c1 = 1.9
  const c3 = c1 + 1
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
}
const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

// Computes the active DNS card pop-up lift (pops up when arriving at top, settles back into place)
function dnsPopLift(p: number) {
  if (p < .20) return 0
  if (p < .34) return 26 * easeOutBack((p - .20) / .14) // pops up with crisp overshoot!
  if (p < .46) return 26 - 6 * easeInOut((p - .34) / .12) // settles slightly at elevated reading height
  if (p < .68) return 20 // clean hold so globe + DNS record lines read clearly
  if (p < .82) return 20 * (1 - easeInOut((p - .68) / .14)) // smoothly slides back into its slot!
  return 0
}

// Computes subtle rocking angle for the active DNS card as it pops out and settles back
function dnsAngle(p: number) {
  if (p < .20) return 4 + 14 * (1 - easeInOut(p / .20)) // flips forward into top slot
  if (p < .82) return 4 - 4 * Math.sin(((p - .20) / .62) * Math.PI) // subtly upright while popped up
  return 4 + 14 * easeInOut((p - .82) / .18) // eases slightly back into stack
}

// Computes the gentle rolling swing angle of the surrounding flipping cards
function flipWave(p: number, offset: number) {
  if (p < .22) return -18 * Math.sin((p / .22) * Math.PI) * offset
  if (p > .80) return -16 * Math.sin(((p - .80) / .20) * Math.PI) * offset
  return 0
}

function DialKnob({ x, y, colors, knobRot }: {
  x: number, y: number, colors: Palette, knobRot: MotionValue<number>
}) {
  const rotate = useTransform(knobRot, deg => `rotate(${deg.toFixed(1)}deg)`)
  return <g transform={`translate(${x} ${y}) matrix(1 ${-slope} 0 1 0 0)`}>
    <ellipse cx="-6" cy="0" rx="14" ry="18" fill={colors.knobBody}/>
    <ellipse cx="0" cy="0" rx="14" ry="18" fill={colors.knobFace}/>
    <motion.g style={{ transform: rotate, transformOrigin: '0px 0px' }}>
      <line x1="-1.5" y1="-11" x2="1.5" y2="11" stroke={colors.knobGroove} strokeWidth="4" strokeLinecap="round"/>
    </motion.g>
  </g>
}

function BracketArch({ a, colors, knobRot }: {
  a: number, colors: Palette, knobRot?: MotionValue<number>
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

  const [kx, ky] = proj(a + 6, 0, cAxle)

  return <g stroke={colors.outline} strokeWidth="2" strokeLinejoin="round">
    <path fill={colors.bracketSide} d={side}/>
    <path fill={colors.bracketFront} d={face(a)}/>
    {/* Rotary dial knob on the foreground right bracket */}
    {knobRot && <DialKnob x={kx} y={ky} colors={colors} knobRot={knobRot}/>}
  </g>
}

function DnsRecordCard({ progress, colors }: { progress: MotionValue<number>, colors: Palette }) {
  const pathD = useTransform(progress, p => buildCardPath(dnsAngle(p), dnsPopLift(p), true))
  const artTransform = useTransform(progress, p => cardTransform(dnsAngle(p), dnsPopLift(p)))
  const ledOpacity = useTransform(progress, p => {
    if (p < .24 || p > .80) return 0
    if (p < .34) return (p - .24) / .10
    if (p > .70) return Math.max(0, 1 - (p - .70) / .10)
    return 1
  })

  return <g>
    <motion.path d={pathD} fill={colors.dnsBg} stroke={colors.dnsEdge} strokeWidth="2" strokeLinejoin="round"/>
    <motion.g style={{ transform: artTransform }}>
      {/* Wireframe Globe Icon (left half of DNS card) */}
      <g transform="translate(-31 0)" fill="none" stroke={colors.dnsGlobe} strokeWidth="2.4">
        <circle r="19"/>
        <ellipse rx="9.5" ry="19"/>
        <line x1="-19" y1="0" x2="19" y2="0"/>
        <line x1="-16.5" y1="-9" x2="16.5" y2="-9"/>
        <line x1="-16.5" y1="9" x2="16.5" y2="9"/>
      </g>
      {/* DNS Record Info Card (right half of DNS card) */}
      <g transform="translate(21 0)">
        <rect x="-26" y="-17" width="52" height="34" rx="5" fill={colors.dnsCard}/>
        <rect x="-18" y="-8" width="32" height="5" rx="2.5" fill={colors.dnsInk}/>
        <rect x="-18" y="3" width="22" height="5" rx="2.5" fill={colors.dnsInk} opacity=".75"/>
        {/* Tiny bright green live record status dot */}
        <circle cx="16" cy="5.5" r="3.2" fill={colors.lamp} opacity=".45"/>
        <motion.circle cx="16" cy="5.5" r="3.5" fill={colors.activeLamp} style={{ opacity: ledOpacity }}/>
      </g>
    </motion.g>
  </g>
}

function FanCard({ baseAngle, waveWeight, shade, progress, colors }: {
  baseAngle: number, waveWeight: number, shade: boolean, progress: MotionValue<number>, colors: Palette
}) {
  const pathD = useTransform(progress, p => buildCardPath(baseAngle + flipWave(p, waveWeight)))
  return <motion.path d={pathD} fill={shade ? colors.cardShade : colors.cardLight}
    stroke={colors.outline} strokeWidth="1.75" strokeLinejoin="round"/>
}

const backAngles = [110, 92, 74, 56, 38, 22]
const frontAngles = [-122, -102, -82, -62]
const cycleDuration = 4600

function Clock({ progress, knobRot, hovering }: {
  progress: MotionValue<number>, knobRot: MotionValue<number>, hovering: MotionValue<number>
}) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    const p = (progress.get() + (delta * speed.current) / cycleDuration) % 1
    progress.set(p)
    // Dial gently spins during card flip phases
    if (p < .24 || p > .80) {
      knobRot.set((knobRot.get() + delta * speed.current * .38) % 360)
    }
  })
  return null
}

export type DnsRecordsProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function DnsRecords({ theme = 'system', paused = false, style, ...props }: DnsRecordsProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start mid-pop so the DNS globe card stands clearly visible on first render
  const progress = useMotionValue(.48)
  const knobRot = useMotionValue(35)
  const hovering = useMotionValue(0)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric DNS records Rolodex with animated pop-up active card"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock progress={progress} knobRot={knobRot} hovering={hovering}/>}
    <motion.g className="dns-records-art" transform="translate(330 388)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Subtle grounded shadow beneath the Rolodex stand */}
      <path fill={colors.shadow} opacity=".08"
        d={`M${pt(-94, -64, 0)}L${pt(96, -64, 0)}L${pt(98, 64, 0)}L${pt(-94, 64, 0)}Z`}/>
      {/* Rolodex stand tray */}
      <RoundedBox aC={0} bC={0} ha={90} hb={58} c0={0} c1={18} r={14}
        top={colors.trayTop} left={colors.trayLeft} right={colors.trayRight}
        outline={colors.outline} inset={colors.trayInset} strokeWidth={2}/>
      {/* Left (rear) vertical arch bracket */}
      <BracketArch a={-aBracket + 6} colors={colors}/>
      {/* Back stack of fanned index cards */}
      {backAngles.map((angle, i) =>
        <FanCard key={`b-${angle}`} baseAngle={angle} waveWeight={.4 + i * .12}
          shade={i % 2 === 0} progress={progress} colors={colors}/>
      )}
      {/* Central horizontal axle connecting both brackets */}
      <path stroke={colors.outline} strokeWidth="14" strokeLinecap="round"
        d={`M${pt(-aBracket + 2, 0, cAxle)}L${pt(aBracket - 2, 0, cAxle)}`}/>
      <path stroke={colors.axle} strokeWidth="10" strokeLinecap="round"
        d={`M${pt(-aBracket + 2, 0, cAxle)}L${pt(aBracket - 2, 0, cAxle)}`}/>
      {/* Active dark DNS record card that pops up cleanly and settles back */}
      <DnsRecordCard progress={progress} colors={colors}/>
      {/* Front stack of fanned index cards resting toward the viewer */}
      {frontAngles.map((angle, i) =>
        <FanCard key={`f-${angle}`} baseAngle={angle} waveWeight={.75 - i * .12}
          shade={i % 2 === 1} progress={progress} colors={colors}/>
      )}
      {/* Right (foreground) vertical arch bracket with rotating dial knob */}
      <BracketArch a={aBracket + 4} colors={colors} knobRot={knobRot}/>
    </motion.g>
  </svg>
}
