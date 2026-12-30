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
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#686f79'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#565d67',
  certTop: '#ffffff',
  certLeft: '#edf0f3',
  certRight: '#d3d8e0',
  certBorder: '#c9cfd8',
  pillBg: '#eef1f5',
  pillInk: '#5c6470',
  textLine: '#c1c7d0',
  sealDark: '#262b33',
  sealMid: '#3a424e',
  sealRing: '#f4f6f9',
  padlock: '#ffffff',
  stampLight: '#ffffff',
  stampMid: '#eff2f5',
  stampShade: '#d5dae2',
  stampRim: '#8d95a1',
  inkPad: '#525a66',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  certTop: '#3a3e44',
  certLeft: '#2c2f35',
  certRight: '#202328',
  certBorder: '#555c66',
  pillBg: '#2b2f36',
  pillInk: '#cfd5de',
  textLine: '#6c7480',
  sealDark: '#1b1f25',
  sealMid: '#2d333c',
  sealRing: '#8d95a1',
  padlock: '#edf0f4',
  stampLight: '#4b4f56',
  stampMid: '#3a3e44',
  stampShade: '#26292e',
  stampRim: '#626973',
  inkPad: '#1d2127',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, inset, strokeWidth = 2 }: {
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
    {inset && <path fill="none" stroke={inset} strokeWidth="2.2" d={buildTopLoop(8, 8, Math.max(4, r - 5), c1)}/>}
  </g>
}

// Generate scalloped rosette seal path around (0, 0)
function buildScallopPath(lobes: number, rOuter: number, rInner: number) {
  let d = ''
  const step = (Math.PI * 2) / lobes
  for (let i = 0; i < lobes; i++) {
    const a0 = i * step
    const aMid = a0 + step / 2
    const a1 = a0 + step
    const x0 = Math.cos(a0) * rInner
    const y0 = Math.sin(a0) * rInner
    const cx = Math.cos(aMid) * rOuter
    const cy = Math.sin(aMid) * rOuter
    const x1 = Math.cos(a1) * rInner
    const y1 = Math.sin(a1) * rInner
    d += i === 0 ? `M${x0.toFixed(2)} ${y0.toFixed(2)}` : ''
    d += `Q${cx.toFixed(2)} ${cy.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`
  }
  return `${d}Z`
}

const sealScallop = buildScallopPath(14, 42, 33)

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

// Key anchor positions on the certificate top surface (c = certTop)
const sealPos: Point = [6, -6]
const dockPos: Point = [58, 52]
const certTop = 22

// Computes stamp world (a, b, lift) along the press → lift → dock → return cycle
function sampleStamp(p: number): [number, number, number] {
  const [sa, sb] = sealPos
  const [da, db] = dockPos

  if (p < .12) {
    // Press firmly down onto the seal center
    const k = easeInOut(p / .12)
    return [sa, sb, 58 * (1 - k)]
  }
  if (p < .20) {
    // Brief firm stamp hold
    return [sa, sb, 0]
  }
  if (p < .34) {
    // Lift swiftly up off the fresh seal
    const k = easeOutCubic((p - .20) / .14)
    return [sa, sb, 64 * k]
  }
  if (p < .50) {
    // Arc over to the right resting dock and set down
    const k = easeInOut((p - .34) / .16)
    const a = sa + (da - sa) * k
    const b = sb + (db - sb) * k
    const lift = 64 * (1 - k) + 22 * Math.sin(k * Math.PI)
    return [a, b, lift]
  }
  if (p < .84) {
    // Rest cleanly in the right dock
    return [da, db, 0]
  }
  // Lift and arc back above the center to stamp again
  const k = easeInOut((p - .84) / .16)
  const a = da + (sa - da) * k
  const b = db + (sb - db) * k
  const lift = 58 * k + 26 * Math.sin(k * Math.PI)
  return [a, b, lift]
}

function SealMark({ progress, colors }: { progress: MotionValue<number>, colors: Palette }) {
  const [sx, sy] = proj(sealPos[0], sealPos[1], certTop)

  // Seal appears briskly at full high contrast as the stamp presses down.
  const sealOpacity = useTransform(progress, p => {
    if (p < .15) return 0
    if (p < .20) return (p - .15) / .05
    if (p < .90) return 1
    if (p < .96) return Math.max(0, 1 - (p - .90) / .06)
    return 0
  })

  const ringOpacity = useTransform(progress, p => {
    if (p < .20 || p > .46) return 0
    return (1 - (p - .20) / .26) * .85
  })
  const ringScale = useTransform(progress, p => {
    if (p < .20) return .7
    return .7 + Math.min(1, (p - .20) / .26) * .95
  })

  const lockGlow = useTransform(progress, p => {
    if (p < .22 || p > .82) return 0
    if (p < .34) return (p - .22) / .12
    if (p > .68) return Math.max(0, 1 - (p - .68) / .14)
    return 1
  })

  return <g transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)}) matrix(1 ${slope} 1 ${-slope} 0 0)`}>
    <motion.g style={{ opacity: sealOpacity }}>
      {/* Two notched ribbon tails extending toward front-left (-v) */}
      <g fill={colors.sealDark} stroke={colors.sealDark} strokeWidth="1.2" strokeLinejoin="round">
        <path d="M-20 -18L-26 -70L-11 -59L-2 -72L0 -22Z"/>
        <path d="M2 -22L2 -72L13 -59L26 -70L20 -18Z"/>
      </g>
      {/* Subtle verification ring burst right after stamp lifts */}
      <motion.circle r="40" fill="none" stroke={colors.activeLamp} strokeWidth="3.5"
        style={{ opacity: ringOpacity, scale: ringScale, transformOrigin: '0px 0px' }}/>
      {/* Scalloped outer rosette seal with crisp rim contrast */}
      <path d={sealScallop} fill={colors.sealDark} stroke={colors.outline} strokeWidth="2.2" strokeLinejoin="round"/>
      <circle r="27" fill={colors.sealMid} stroke={colors.sealRing} strokeWidth="2.8"/>
      {/* Padlock icon (flips upright inside the certificate plane) */}
      <g transform="rotate(-90) scale(.95)">
        <path d="M-8-2V-10A8 8 0 0 1 8-10V-2" fill="none" stroke={colors.padlock} strokeWidth="4.6" strokeLinecap="round"/>
        <rect x="-13" y="-3" width="26" height="21" rx="4.2" fill={colors.padlock} stroke={colors.sealDark} strokeWidth="1.4"/>
        <circle cx="0" cy="7" r="3.4" fill={colors.sealDark}/>
        {/* Bright green verified glow overlay on padlock */}
        <motion.g style={{ opacity: lockGlow }}>
          <path d="M-8-2V-10A8 8 0 0 1 8-10V-2" fill="none" stroke={colors.activeLamp} strokeWidth="4.6" strokeLinecap="round"/>
          <rect x="-13" y="-3" width="26" height="21" rx="4.2" fill={colors.activeLamp} stroke={colors.sealDark} strokeWidth="1.4"/>
          <circle cx="0" cy="7" r="3.4" fill={colors.sealDark}/>
        </motion.g>
      </g>
    </motion.g>
  </g>
}

function Stamp({ progress, colors, gradId }: {
  progress: MotionValue<number>, colors: Palette, gradId: string
}) {
  const bodyTransform = useTransform(progress, p => {
    const [a, b, lift] = sampleStamp(p)
    const [x, y] = proj(a, b, certTop + lift)
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })
  const shadowTransform = useTransform(progress, p => {
    const [a, b] = sampleStamp(p)
    const [x, y] = proj(a, b, certTop)
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })
  const shadowOpacity = useTransform(progress, p => {
    const [, , lift] = sampleStamp(p)
    return Math.max(.05, .18 - lift * .002)
  })
  const shadowScale = useTransform(progress, p => {
    const [, , lift] = sampleStamp(p)
    return Math.max(.68, 1 - lift * .0045)
  })

  return <>
    {/* Grounded dynamic stamp shadow on the certificate surface */}
    <motion.g style={{ transform: shadowTransform }}>
      <motion.ellipse rx="32" ry="17" fill={colors.shadow}
        style={{ opacity: shadowOpacity, scale: shadowScale, transformOrigin: '0px 0px' }}/>
    </motion.g>
    {/* 3D Rubber Stamp body */}
    <motion.g style={{ transform: bodyTransform }}>
      <g stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round">
        {/* Bottom ink pad ring */}
        <path d="M-29-14V-4A29 15 0 0 0 29-4V-14Z" fill={colors.inkPad}/>
        {/* Lower circular stamp base collar */}
        <path d="M-30-26V-11A30 15.5 0 0 0 30-11V-26Z" fill={`url(#${gradId})`}/>
        <ellipse cx="0" cy="-26" rx="30" ry="15.5" fill={colors.stampLight}/>
        {/* Smooth sculpted hourglass handle & bulbous knob */}
        <path fill={`url(#${gradId})`}
          d="M-19-26C-16-42-10-56-13-74C-16-90-27-98-27-118
             C-27-136-15-146 0-146C15-146 27-136 27-118
             C27-98 16-90 13-74C10-56 16-42 19-26
             A19 10 0 0 1-19-26Z"/>
        {/* Subtle rim collar crease */}
        <path d="M-19-26A19 10 0 0 0 19-26" fill="none" stroke={colors.stampRim} strokeWidth="1.2" opacity=".7"/>
      </g>
    </motion.g>
  </>
}

const cycleDuration = 4600

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.85 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type TlsCertificateProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function TlsCertificate({ theme = 'system', paused = false, style, ...props }: TlsCertificateProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused
  const uid = useId().replace(/:/g, '')
  const gradId = `stamp-grad-${uid}`

  // Initial frame shows the freshly stamped TLS seal beside the docked stamp
  const progress = useMotionValue(.60)
  const hovering = useMotionValue(0)
  const [certCX, certCY] = proj(0, 0, certTop)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric TLS certificate with animated verification stamp"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={gradId} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0%" stopColor={colors.stampMid}/>
        <stop offset="32%" stopColor={colors.stampLight}/>
        <stop offset="74%" stopColor={colors.stampMid}/>
        <stop offset="100%" stopColor={colors.stampShade}/>
      </linearGradient>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="tls-certificate-art" transform="translate(330 390)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Grounded contact shadow beneath the certificate slab */}
      <path fill={colors.shadow} opacity=".09"
        d={boxFace(-108, -108, 0, 110, -108, 0, 112, 110, 0, -108, 110, 0)}/>
      {/* Certificate document slab */}
      <RoundedBox aC={0} bC={0} ha={104} hb={104} c0={0} c1={certTop} r={14}
        top={colors.certTop} left={colors.certLeft} right={colors.certRight}
        outline={colors.outline} inset={colors.certBorder} strokeWidth={2.05}/>
      {/* Document top details: header pill + 4 field text lines */}
      <g transform={`translate(${certCX.toFixed(2)} ${certCY.toFixed(2)}) matrix(1 ${slope} 1 ${-slope} 0 0)`}>
        {/* Header CN / domain badge pill along upper-right edge */}
        <rect x="-14" y="48" width="76" height="22" rx="11" fill={colors.pillBg} stroke={colors.outline} strokeWidth="1.5"/>
        <rect x="0" y="56.5" width="48" height="5" rx="2.5" fill={colors.pillInk}/>
        {/* Four certificate field lines on the left side */}
        {[48, 28, 8, -12].map((v, i) =>
          <rect key={v} x="-74" y={v} width={i === 3 ? 32 : 44} height="6" rx="3" fill={colors.textLine}/>
        )}
      </g>
      {/* Scalloped TLS seal & padlock stamped onto the document */}
      <SealMark progress={progress} colors={colors}/>
      {/* Animated 3D rubber stamp */}
      <Stamp progress={progress} colors={colors} gradId={gradId}/>
    </motion.g>
  </svg>
}
