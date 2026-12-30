import { useState, useSyncExternalStore, type SVGProps } from 'react'
import { motion, useAnimationFrame, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion'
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
const trayTop = 18
const rInner = 5
const rOuter = 94
const cardHalfW = 64
const searchStart = 500
const foundAt = 1800
const uprightAt = 2200
const revealAt = 2500
const resetAt = 4500
const cycleDuration = 5000
const dnsBackAngle = 96
const readingTime = 3000
const whiteCardStagger = 100
const whiteTurnDuration = 700
const restingAngles = [112, 104, -126, -119]
const searchingAngles = [30, 40, 50, 60, 70, 80, 90]

const ramp = (time: number, start: number, end: number) =>
  Math.max(0, Math.min(1, (time - start) / (end - start)))
const smooth = (t: number) => t * t * (3 - 2 * t)
const settle = (t: number) => 1 - (1 - t) ** 3 * (1 + 3 * t)

// Helper returning a rounded index card path projected at angle θ (0 = straight up, - = front, + = back)
function buildCardPath(deg: number, lift = 0, hasTab = false) {
  const rad = deg * Math.PI / 180
  const s = Math.sin(rad)
  const c = Math.cos(rad)
  const r0 = rInner
  // The returning cards pass below the tray, so only draw the part above it.
  const limit = c < 0 ? (trayTop - cAxle) / c : Infinity
  const r1 = Math.min(rOuter + lift, limit)
  const cr = Math.max(0, 9 - (rOuter + lift - r1))
  const P = (a: number, r: number) => pt(a, r * s, cAxle + r * c)

  if (!hasTab) {
    return `M${P(-cardHalfW, r0)}L${P(-cardHalfW, r1 - cr)}Q${P(-cardHalfW, r1)} ${P(-cardHalfW + cr, r1)}
      L${P(cardHalfW - cr, r1)}Q${P(cardHalfW, r1)} ${P(cardHalfW, r1 - cr)}
      L${P(cardHalfW, r0)}Z`
  }

  const tip = Math.min(r1 + 12, limit)
  return `M${P(-cardHalfW, r0)}L${P(-cardHalfW, r1 - cr)}Q${P(-cardHalfW, r1)} ${P(-cardHalfW + cr, r1)}
    L${P(-24, r1)}L${P(-17, tip)}L${P(11, tip)}L${P(18, r1)}
    L${P(cardHalfW - cr, r1)}Q${P(cardHalfW, r1)} ${P(cardHalfW, r1 - cr)}
    L${P(cardHalfW, r0)}Z`
}

// Exact affine transform placing 2D artwork flush on a card tilted at angle θ
function cardTransform(deg: number, lift = 0) {
  const rad = deg * Math.PI / 180
  const s = Math.sin(rad)
  const c = Math.cos(rad)
  const rMid = (rInner + rOuter + lift) / 2
  const [cx, cy] = proj(0, rMid * s, cAxle + rMid * c)
  return `matrix(1, ${slope}, ${(-s).toFixed(4)}, ${(s * slope + c).toFixed(4)}, ${cx.toFixed(2)}, ${cy.toFixed(2)})`
}

function dnsPopLift(time: number) {
  const t = ramp(time, uprightAt, revealAt)
  const spring = smooth(t) + .53 * Math.sin(Math.PI * t) ** 2 * t
  return 15 * spring * (1 - smooth(ramp(time, resetAt, resetAt + 130)))
}

function DialKnob({ x, y, colors, elapsed }: {
  x: number, y: number, colors: Palette, elapsed: MotionValue<number>
}) {
  const rotate = useTransform(elapsed, time => {
    const search = settle(ramp(time, searchStart, foundAt))
    const select = settle(ramp(time, foundAt, uprightAt))
    const reset = smooth(ramp(time, resetAt, cycleDuration))
    return `rotate(${35 + 220 * search + 85 * select + 55 * reset}deg)`
  })
  return <g transform={`translate(${x} ${y}) matrix(1 ${-slope} 0 1 0 0)`}>
    <ellipse cx="-6" cy="0" rx="14" ry="18" fill={colors.knobBody}/>
    <ellipse cx="0" cy="0" rx="14" ry="18" fill={colors.knobFace}/>
    <motion.g style={{ transform: rotate, transformOrigin: '0px 0px' }}>
      <line x1="-1.5" y1="-11" x2="1.5" y2="11" stroke={colors.knobGroove} strokeWidth="4" strokeLinecap="round"/>
    </motion.g>
  </g>
}

function BracketArch({ a, colors, elapsed }: {
  a: number, colors: Palette, elapsed?: MotionValue<number>
}) {
  const halfB = 22
  const rTop = 22
  const cBot = trayTop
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
    {elapsed && <DialKnob x={kx} y={ky} colors={colors} elapsed={elapsed}/>}
  </g>
}

function DnsRecordCard({ angle, lift, artwork, lamp, colors }: {
  angle: number, lift: number, artwork: number, lamp: number, colors: Palette
}) {
  return <g>
    <path d={buildCardPath(angle, lift, true)} fill={colors.dnsBg} stroke={colors.dnsEdge}
      strokeWidth="2" strokeLinejoin="round"/>
    <g transform={cardTransform(angle, lift)} opacity={artwork}>
      <g transform="translate(-31 0)" fill="none" stroke={colors.dnsGlobe} strokeWidth="2.4">
        <circle r="19"/>
        <ellipse rx="9.5" ry="19"/>
        <path d="M-19 0H19M-16.5-9H16.5M-16.5 9H16.5"/>
      </g>
      <g transform="translate(22 0)">
        <rect x="-32" y="-17" width="64" height="34" rx="5" fill={colors.dnsCard}/>
        <g fill={colors.dnsInk} fontFamily="system-ui, sans-serif">
          <text x="-26" y="-3" fontSize="8.5" fontWeight="700">example.com</text>
          <text x="-26" y="9" fontSize="7">A  192.0.2.10</text>
        </g>
        <circle cx="24" cy="7" r="2.7" fill={colors.lamp} opacity=".45"/>
        <circle cx="24" cy="7" r="2.7" fill={colors.activeLamp} opacity={lamp}/>
      </g>
    </g>
  </g>
}

function cardDepth(angle: number) {
  const rad = angle * Math.PI / 180
  // The camera sees the fronts and tops of the cards along this depth axis.
  return 2 * slope * Math.cos(rad) - Math.sin(rad)
}

function CardWheel({ elapsed, reducedMotion, colors }: {
  elapsed: MotionValue<number>, reducedMotion: boolean, colors: Palette
}) {
  const [time, setTime] = useState(() => elapsed.get())
  useMotionValueEvent(elapsed, 'change', setTime)
  const frame = reducedMotion ? readingTime : time
  const rewind = smooth(ramp(frame, resetAt, cycleDuration))
  const dnsTurn = settle(ramp(frame, foundAt, uprightAt))
  const dnsAngle = dnsBackAngle * (1 - dnsTurn) + (dnsBackAngle - 360) * rewind
  const lift = dnsPopLift(frame)
  const whiteCards = searchingAngles.map((back, index) => {
    const start = searchStart + index * whiteCardStagger
    const front = -111 + index * 9
    const flip = smooth(ramp(frame, start, start + whiteTurnDuration))
    const angle = back + (front - back) * flip + (back - front - 360) * rewind
    return { id: `search-${index}`, angle, selected: false }
  })
  const cards = [
    ...whiteCards,
    ...restingAngles.map(angle => ({ id: `rest-${angle}`, angle, selected: false })),
    { id: 'dns', angle: dnsAngle, selected: true }
  ].sort((a, b) => cardDepth(a.angle) - cardDepth(b.angle))

  const artwork = smooth(ramp(frame, uprightAt - 110, uprightAt))
    * (1 - smooth(ramp(frame, resetAt, resetAt + 90)))
  const lamp = smooth(ramp(frame, uprightAt, revealAt))
  const shadowAngle = dnsAngle * Math.PI / 180
  const shadowOffset = 31 * Math.sin(shadowAngle)
  const shadowOpacity = .08 + .1 * Math.abs(Math.sin(shadowAngle))

  return <g>
    <ellipse transform={`translate(${pt(0, shadowOffset, trayTop)}) matrix(1 ${slope} 1 ${-slope} 0 0)`}
      rx="48" ry={8 + 7 * Math.abs(Math.sin(shadowAngle))} fill={colors.shadow} opacity={shadowOpacity}/>
    {cards.map(({ id, angle, selected }) => {
      if (selected) {
        return <DnsRecordCard key={id} angle={angle} lift={lift} artwork={artwork} lamp={lamp} colors={colors}/>
      }
      const path = buildCardPath(angle)
      const shade = .15 + .75 * (1 - ramp(cardDepth(angle), -.8, 1.45))
      return <g key={id}>
        <path d={path} fill={colors.cardLight}/>
        <path d={path} fill={colors.cardShade} opacity={shade}/>
        <path d={path} stroke={colors.outline} strokeWidth="1.75" strokeLinejoin="round"/>
      </g>
    })}
  </g>
}

function Clock({ elapsed }: { elapsed: MotionValue<number> }) {
  useAnimationFrame((_, delta) => {
    elapsed.set((elapsed.get() + delta) % cycleDuration)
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
  const elapsed = useMotionValue(0)

  return <svg viewBox="0 0 660 611" fill="none" role="img"
    aria-label="Isometric rotary file searching DNS records and selecting the A record for example.com"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock elapsed={elapsed}/>}
    <g className="dns-records-art" transform="translate(330 388)">
      {/* Rounded base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Subtle grounded shadow beneath the Rolodex stand */}
      <path fill={colors.shadow} opacity=".08"
        d={`M${pt(-94, -64, 0)}L${pt(96, -64, 0)}L${pt(98, 64, 0)}L${pt(-94, 64, 0)}Z`}/>
      {/* Rolodex stand tray */}
      <RoundedBox aC={0} bC={0} ha={90} hb={58} c0={0} c1={trayTop} r={14}
        top={colors.trayTop} left={colors.trayLeft} right={colors.trayRight}
        outline={colors.outline} inset={colors.trayInset} strokeWidth={2}/>
      {/* Left (rear) vertical arch bracket */}
      <BracketArch a={-aBracket + 6} colors={colors}/>
      {/* Central horizontal axle connecting both brackets */}
      <path stroke={colors.outline} strokeWidth="14" strokeLinecap="round"
        d={`M${pt(-aBracket + 2, 0, cAxle)}L${pt(aBracket - 2, 0, cAxle)}`}/>
      <path stroke={colors.axle} strokeWidth="10" strokeLinecap="round"
        d={`M${pt(-aBracket + 2, 0, cAxle)}L${pt(aBracket - 2, 0, cAxle)}`}/>
      <CardWheel elapsed={elapsed} reducedMotion={prefersReducedMotion} colors={colors}/>
      {/* Right (foreground) vertical arch bracket with rotating dial knob */}
      <BracketArch a={aBracket + 4} colors={colors} elapsed={elapsed}/>
    </g>
  </svg>
}
