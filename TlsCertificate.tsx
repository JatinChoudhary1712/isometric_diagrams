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
  certTopLight: '#ffffff',
  certTopShade: '#f2f5f9',
  certLeftLight: '#f3f5f8',
  certLeftShade: '#e2e6ec',
  certRightLight: '#dce1e8',
  certRightShade: '#c6cdd7',
  certBorder: '#c9cfd8',
  bevelHi: '#ffffff',
  pillBg: '#eef1f5',
  pillInk: '#5c6470',
  textLine: '#c1c7d0',
  sealDark: '#262b33',
  sealMid: '#3a424e',
  sealRing: '#f4f6f9',
  padlock: '#ffffff',
  stampTopLight: '#ffffff',
  stampTopShade: '#ebeff4',
  stampLeft: '#f1f3f6',
  stampRight: '#d6dbe2',
  stampNeckHi: '#ffffff',
  stampNeckMid: '#e6eaef',
  stampNeckShade: '#c0c8d4',
  stampGroove: '#b5bdc8',
  inkPad: '#343B44',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#14171c',
  outline: '#a8a8a8',
  certTopLight: '#424750',
  certTopShade: '#343940',
  certLeftLight: '#333840',
  certLeftShade: '#262a30',
  certRightLight: '#282c33',
  certRightShade: '#1c2026',
  certBorder: '#555c66',
  bevelHi: '#626a76',
  pillBg: '#2b2f36',
  pillInk: '#cfd5de',
  textLine: '#6c7480',
  sealDark: '#1b1f25',
  sealMid: '#2d333c',
  sealRing: '#9ba3af',
  padlock: '#ffffff',
  stampTopLight: '#565d67',
  stampTopShade: '#424852',
  stampLeft: '#3a3e45',
  stampRight: '#272a30',
  stampNeckHi: '#606773',
  stampNeckMid: '#414750',
  stampNeckShade: '#26292f',
  stampGroove: '#69707a',
  inkPad: '#1c2026',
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

const sealScallop = buildScallopPath(14, 38, 30)

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

// Seal sits cleanly in the lower-left area (ribbons inside border); stamper rests top-right.
const sealPos: Point = [14, -44]
const dockPos: Point = [18, 56]
const certTop = 22

// Stamper presses directly onto the bottom-left seal → lifts away to reveal the green lock → docks top-right.
function sampleStamp(p: number): [number, number, number] {
  const [sa, sb] = sealPos
  const [da, db] = dockPos

  if (p < .13) {
    // Press firmly down onto the bottom-left seal spot
    const k = easeInOut(p / .13)
    return [sa, sb, 56 * (1 - k)]
  }
  if (p < .21) {
    // Firm stamp impression hold
    return [sa, sb, 0]
  }
  if (p < .35) {
    // Lift smoothly up to reveal the freshly stamped green lock seal
    const k = easeOutCubic((p - .21) / .14)
    return [sa, sb, 64 * k]
  }
  if (p < .51) {
    // Glide across to the top-right corner dock and set down
    const k = easeInOut((p - .35) / .16)
    const a = sa + (da - sa) * k
    const b = sb + (db - sb) * k
    const lift = 64 * (1 - k) + 20 * Math.sin(k * Math.PI)
    return [a, b, lift]
  }
  if (p < .84) {
    // Rest cleanly in the top-right corner
    return [da, db, 0]
  }
  // Lift and arc back over the bottom-left seal for the next press
  const k = easeInOut((p - .84) / .16)
  const a = da + (sa - da) * k
  const b = db + (sb - db) * k
  const lift = 56 * k + 24 * Math.sin(k * Math.PI)
  return [a, b, lift]
}

function SealMark({ progress, colors, glowId }: { progress: MotionValue<number>, colors: Palette, glowId: string }) {
  const [sx, sy] = proj(sealPos[0], sealPos[1], certTop)

  // Appears crisply right as the stamper lifts off the bottom-left seal.
  const sealOpacity = useTransform(progress, p => {
    if (p < .17) return 0
    if (p < .23) return (p - .17) / .06
    if (p < .90) return 1
    if (p < .96) return Math.max(0, 1 - (p - .90) / .06)
    return 0
  })

  const ringOpacity = useTransform(progress, p => {
    if (p < .21 || p > .48) return 0
    return (1 - (p - .21) / .27) * .9
  })
  const ringScale = useTransform(progress, p => {
    if (p < .21) return .72
    return .72 + Math.min(1, (p - .21) / .27) * .9
  })

  const lockGlow = useTransform(progress, p => {
    if (p < .21 || p > .88) return 0
    if (p < .30) return (p - .21) / .09
    if (p > .78) return Math.max(0, 1 - (p - .78) / .10)
    return 1
  })
  const lockHaloOpacity = useTransform(lockGlow, v => v * 0.6)

  return <g transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)}) matrix(1 ${slope} 1 ${-slope} 0 0)`}>
    <motion.g style={{ opacity: sealOpacity }}>
      {/* Two notched ribbon tails tucked cleanly inside the bottom-left corner */}
      <g fill={colors.sealDark} stroke={colors.sealDark} strokeWidth="1.2" strokeLinejoin="round">
        <path d="M-18 -16L-24 -54L-11 -45L-2 -56L0 -18Z"/>
        <path d="M2 -18L2 -56L13 -45L24 -54L18 -16Z"/>
      </g>
      {/* Expanding green verification burst right as the stamper lifts */}
      <motion.circle r="37" fill="none" stroke={colors.lamp} strokeWidth="6" filter={`url(#${glowId})`}
        style={{ opacity: ringOpacity, scale: ringScale, transformOrigin: '0px 0px' }}/>
      <motion.circle r="37" fill="none" stroke={colors.activeLamp} strokeWidth="3.2"
        style={{ opacity: ringOpacity, scale: ringScale, transformOrigin: '0px 0px' }}/>
      {/* High-contrast scalloped outer rosette seal */}
      <path d={sealScallop} fill={colors.sealDark} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"/>
      <circle r="24" fill={colors.sealMid} stroke={colors.sealRing} strokeWidth="2.6"/>
      {/* Subtle neon green inner halo when verified */}
      <motion.circle r="24" fill="none" stroke={colors.lamp} strokeWidth="4.2" filter={`url(#${glowId})`}
        style={{ opacity: lockHaloOpacity }}/>
      {/* Padlock oriented upright along the certificate (shackle up, lock body downward toward ribbons) */}
      <g transform="rotate(180) scale(.86)">
        <path d="M-8-2V-10A8 8 0 0 1 8-10V-2" fill="none" stroke={colors.padlock} strokeWidth="4.6" strokeLinecap="round"/>
        <rect x="-13" y="-3" width="26" height="21" rx="4.2" fill={colors.padlock} stroke={colors.sealDark} strokeWidth="1.4"/>
        <circle cx="0" cy="7" r="3.4" fill={colors.sealDark}/>
        <motion.g style={{ opacity: lockGlow }}>
          <path d="M-8-2V-10A8 8 0 0 1 8-10V-2" fill="none" stroke={colors.activeLamp} strokeWidth="4.6" strokeLinecap="round"/>
          <rect x="-13" y="-3" width="26" height="21" rx="4.2" fill={colors.activeLamp} stroke={colors.sealDark} strokeWidth="1.4"/>
          <circle cx="0" cy="7" r="3.4" fill={colors.sealDark}/>
        </motion.g>
      </g>
    </motion.g>
  </g>
}

// Professional isometric authentication stamper:
// Isometric rounded-square platen base aligned with the certificate, short cylindrical neck, and flat wide grip cap.
function Stamp({ progress, colors, gradId, stampTopGradId }: {
  progress: MotionValue<number>, colors: Palette, gradId: string, stampTopGradId: string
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
    return Math.max(.05, .17 - lift * .0019)
  })
  const shadowScale = useTransform(progress, p => {
    const [, , lift] = sampleStamp(p)
    return Math.max(.72, 1 - lift * .004)
  })

  const neckR = 13.5
  const neckBot = 18
  const neckTop = 44
  const gripRx = 34
  const gripRy = 17.5
  const gripH = 13

  return <>
    {/* Dynamic isometric stamp shadow grounded on the certificate */}
    <motion.g style={{ transform: shadowTransform }}>
      <motion.path fill={colors.shadow}
        d={boxFace(-34, -34, 0, 34, -34, 0, 34, 34, 0, -34, 34, 0)}
        style={{ opacity: shadowOpacity, scale: shadowScale, transformOrigin: '0px 0px' }}/>
    </motion.g>

    {/* Isometric authentication stamper */}
    <motion.g style={{ transform: bodyTransform }}>
      {/* Thin dark ink-pad layer flush with the certificate plane */}
      <RoundedBox aC={0} bC={0} ha={31} hb={31} c0={0} c1={5} r={8}
        top={colors.inkPad} left={colors.inkPad} right={colors.inkPad} outline={colors.outline} strokeWidth={1.6}/>
      {/* Isometric platen base aligned with the certificate */}
      <RoundedBox aC={0} bC={0} ha={33} hb={33} c0={5} c1={neckBot} r={9}
        top={`url(#${stampTopGradId})`} left={colors.stampLeft} right={colors.stampRight} outline={colors.outline} strokeWidth={1.95}/>
      {/* Soft contact shadow where cylindrical neck meets platen */}
      <ellipse cx="0" cy={-neckBot + 1} rx={neckR + 4.5} ry="9" fill={colors.shadow} opacity=".12"/>
      {/* Short cylindrical handle neck */}
      <g stroke={colors.outline} strokeWidth="1.95" strokeLinejoin="round">
        <path fill={`url(#${gradId})`}
          d={`M${-neckR} ${-neckTop}V${-neckBot}A${neckR} 7 0 0 0 ${neckR} ${-neckBot}V${-neckTop}Z`}/>
        {/* Flat, wider machined top grip cap */}
        <path fill={`url(#${gradId})`}
          d={`M${-gripRx} ${-(neckTop + gripH)}V${-neckTop}A${gripRx} ${gripRy} 0 0 0 ${gripRx} ${-neckTop}V${-(neckTop + gripH)}Z`}/>
        <ellipse cx="0" cy={-(neckTop + gripH)} rx={gripRx} ry={gripRy} fill={`url(#${stampTopGradId})`}/>
        {/* Subtle concentric machined top ring detail + rim bevel */}
        <ellipse cx="0" cy={-(neckTop + gripH)} rx={gripRx - 3} ry={gripRy - 1.7} fill="none" stroke={colors.bevelHi} strokeWidth="1.1" opacity=".55"/>
        <ellipse cx="0" cy={-(neckTop + gripH)} rx={gripRx - 9} ry={gripRy - 4.8} fill="none" stroke={colors.stampGroove} strokeWidth="1.4"/>
      </g>
    </motion.g>
  </>
}

const cycleDuration = 4800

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
  const gradId = `tls-stamp-neck-${uid}`
  const stampTopGradId = `tls-stamp-top-${uid}`
  const certTopGradId = `tls-cert-top-${uid}`
  const certLeftGradId = `tls-cert-left-${uid}`
  const certRightGradId = `tls-cert-right-${uid}`
  const glowId = `tls-glow-${uid}`

  // Initial frame shows the newly stamped bottom-left green lock seal & stamper docked top-right
  const progress = useMotionValue(.60)
  const hovering = useMotionValue(0)
  const [certCX, certCY] = proj(0, 0, certTop)

  // Soft rounded contact shadow matching the certificate slab footprint
  const certShadow = (() => {
    const a0 = -109, a1 = 111, b0 = -109, b1 = 111, r = 16
    return `M${pt(a0 + r, b0, -1)}L${pt(a1 - r, b0, -1)}Q${pt(a1, b0, -1)} ${pt(a1, b0 + r, -1)}
      L${pt(a1, b1 - r, -1)}Q${pt(a1, b1, -1)} ${pt(a1 - r, b1, -1)}
      L${pt(a0 + r, b1, -1)}Q${pt(a0, b1, -1)} ${pt(a0, b1 - r, -1)}
      L${pt(a0, b0 + r, -1)}Q${pt(a0, b0, -1)} ${pt(a0 + r, b0, -1)}Z`
  })()

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric TLS certificate with animated authentication stamper"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={gradId} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0%" stopColor={colors.stampNeckMid}/>
        <stop offset="28%" stopColor={colors.stampNeckHi}/>
        <stop offset="64%" stopColor={colors.stampNeckMid}/>
        <stop offset="90%" stopColor={colors.stampNeckShade}/>
        <stop offset="100%" stopColor={colors.stampNeckMid}/>
      </linearGradient>
      <linearGradient id={stampTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.stampTopLight}/>
        <stop offset="100%" stopColor={colors.stampTopShade}/>
      </linearGradient>
      <linearGradient id={certTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.certTopLight}/>
        <stop offset="100%" stopColor={colors.certTopShade}/>
      </linearGradient>
      <linearGradient id={certLeftGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.certLeftLight}/>
        <stop offset="100%" stopColor={colors.certLeftShade}/>
      </linearGradient>
      <linearGradient id={certRightGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.certRightLight}/>
        <stop offset="100%" stopColor={colors.certRightShade}/>
      </linearGradient>
      <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3.2"/>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="tls-certificate-art" transform="translate(330 388)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Grounded rounded contact shadow beneath the certificate slab */}
      <path fill={colors.shadow} opacity={colors === dark ? '.24' : '.09'} d={certShadow}/>
      {/* Certificate document slab */}
      <RoundedBox aC={0} bC={0} ha={104} hb={104} c0={0} c1={certTop} r={14}
        top={`url(#${certTopGradId})`} left={`url(#${certLeftGradId})`} right={`url(#${certRightGradId})`}
        outline={colors.outline} inset={colors.certBorder} strokeWidth={2.05}/>
      {/* Document top details arranged cleanly clear of bottom-left seal and top-right stamper */}
      <g transform={`translate(${certCX.toFixed(2)} ${certCY.toFixed(2)}) matrix(1 ${slope} 1 ${-slope} 0 0)`}>
        {/* Header CN / domain badge pill along upper-left edge */}
        <rect x="-86" y="48" width="56" height="20" rx="10" fill={colors.pillBg} stroke={colors.outline} strokeWidth="1.5"/>
        <rect x="-76" y="55.5" width="36" height="5" rx="2.5" fill={colors.pillInk}/>
        {/* Four certificate field lines along the center-left */}
        {[28, 10, -8].map((v, i) =>
          <rect key={v} x="-82" y={v} width={i === 2 ? 32 : 46} height="6" rx="3" fill={colors.textLine}/>
        )}
        {/* Bottom-right signature / validity line */}
        <rect x="44" y="-56" width="38" height="5.5" rx="2.75" fill={colors.textLine}/>
        <rect x="44" y="-42" width="26" height="5.5" rx="2.75" fill={colors.textLine} opacity=".75"/>
      </g>
      {/* Scalloped TLS seal & bright green lock in the bottom-left corner */}
      <SealMark progress={progress} colors={colors} glowId={glowId}/>
      {/* Professional isometric authentication stamper */}
      <Stamp progress={progress} colors={colors} gradId={gradId} stampTopGradId={stampTopGradId}/>
    </motion.g>
  </svg>
}
