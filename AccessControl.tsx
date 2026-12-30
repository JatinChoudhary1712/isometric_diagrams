import { useId, useRef, useSyncExternalStore, type SVGProps } from 'react'
import { motion, useAnimationFrame, useMotionValue, useTransform, type MotionValue } from 'framer-motion'
import { useReducedMotionPreference } from './ServerTower'
import './server-tower.css'

const slope = .52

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

const light = {
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#686f79'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#5c636e',
  plinthTopLight: '#f8f9fb',
  plinthTopShade: '#e8ecf1',
  plinthSideLight: '#e6eaf0',
  plinthSideMid: '#d5dbe3',
  plinthSideDark: '#bfc7d2',
  plinthRim: '#ffffff',
  bollardLight: '#ffffff',
  bollardMid: '#eef1f5',
  bollardShade: '#cfd6df',
  ringLight: '#ffffff',
  ringShade: '#e7ebf0',
  diskIdle: '#ebeff3',
  diskActive: '#343B44',
  iconIdle: '#5a626d',
  iconActive: '#e6ebf2',
  gateBodyTop: '#596270',
  gateBodyBot: '#424a56',
  gateTop: '#76808f',
  gateStripIdle: '#b0b7c2',
  chevronIdle: '#b4bbc5',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#14171c',
  outline: '#a8a8a8',
  plinthTopLight: '#3f444d',
  plinthTopShade: '#31363e',
  plinthSideLight: '#323740',
  plinthSideMid: '#272b32',
  plinthSideDark: '#1d2026',
  plinthRim: '#555d69',
  bollardLight: '#505661',
  bollardMid: '#3a3f48',
  bollardShade: '#262a31',
  ringLight: '#4c525c',
  ringShade: '#363b43',
  diskIdle: '#262a30',
  diskActive: '#1a1e24',
  iconIdle: '#9ca3ad',
  iconActive: '#eef2f7',
  gateBodyTop: '#5c6470',
  gateBodyBot: '#454c57',
  gateTop: '#76808e',
  gateStripIdle: '#a3aab4',
  chevronIdle: '#5a6069',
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

// Smooth cubic ease for realistic barrier swing motion
const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

// Synchronize green approval state cleanly with the gate opening/open window.
function gateOpenAmount(p: number) {
  if (p < .28) return 0
  if (p < .44) return easeInOut((p - .28) / .16)
  if (p < .76) return 1
  if (p < .90) return 1 - easeInOut((p - .76) / .14)
  return 0
}

function activeAmount(p: number) {
  if (p < .28) return 0
  if (p < .36) return (p - .28) / .08
  if (p < .76) return 1
  if (p < .86) return 1 - (p - .76) / .10
  return 0
}

function SwingGate({ side, progress, colors, gateGradId, glowId }: {
  side: 'left' | 'right', progress: MotionValue<number>, colors: Palette, gateGradId: string, glowId: string
}) {
  const isLeft = side === 'left'
  // Hinge anchored safely inside the bollard cylinder (inner edge is ±71).
  const pivotX = isLeft ? -82 : 82
  const ledOpacity = useTransform(progress, activeAmount)
  const haloOpacity = useTransform(ledOpacity, v => v * 0.72)
  const h = 68
  const r = 14

  // Compute flap geometry directly from open amount so the hinge never detaches in any browser.
  const flapD = useTransform(progress, p => {
    const w = 78 - 54 * gateOpenAmount(p) // 78 closed (±4 center seam) → 24 open (peeks cleanly out of bollard)
    const rr = Math.min(r, w * .45)
    return isLeft
      ? `M0 ${-h / 2}H${(w - rr).toFixed(2)}Q${w.toFixed(2)} ${-h / 2} ${w.toFixed(2)} ${-h / 2 + rr}V${h / 2 - rr}Q${w.toFixed(2)} ${h / 2} ${(w - rr).toFixed(2)} ${h / 2}H0Z`
      : `M0 ${-h / 2}H${-(w - rr).toFixed(2)}Q${(-w).toFixed(2)} ${-h / 2} ${(-w).toFixed(2)} ${-h / 2 + rr}V${h / 2 - rr}Q${(-w).toFixed(2)} ${h / 2} ${-(w - rr).toFixed(2)} ${h / 2}H0Z`
  })
  const rimD = useTransform(progress, p => {
    const w = 78 - 54 * gateOpenAmount(p)
    const rr = Math.min(r, w * .45)
    return isLeft
      ? `M0 ${-h / 2}H${(w - rr).toFixed(2)}Q${w.toFixed(2)} ${-h / 2} ${(w - 3).toFixed(2)} ${-h / 2 + 6}H0Z`
      : `M0 ${-h / 2}H${-(w - rr).toFixed(2)}Q${(-w).toFixed(2)} ${-h / 2} ${-(w - 3).toFixed(2)} ${-h / 2 + 6}H0Z`
  })
  const stripX = useTransform(progress, p => {
    const w = 78 - 54 * gateOpenAmount(p)
    return isLeft ? w - 12 : -(w - 7)
  })

  return <g transform={`translate(${pivotX} -104)`}>
    <motion.path d={flapD} fill={`url(#${gateGradId})`} stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round"/>
    <motion.path d={rimD} fill={colors.gateTop} opacity=".72"/>
    {/* Inner edge indicator strip (lights bright green when granted) */}
    <motion.rect x={stripX} y="-13" width="5" height="26" rx="2.5" fill={colors.gateStripIdle}/>
    <motion.rect x={stripX} y="-13" width="5" height="26" rx="2.5" fill={colors.lamp}
      filter={`url(#${glowId})`} style={{ opacity: haloOpacity }}/>
    <motion.rect x={stripX} y="-13" width="5" height="26" rx="2.5" fill={colors.activeLamp} style={{ opacity: ledOpacity }}/>
  </g>
}

function Bollard({ x, kind, progress, colors, gradId, bezelGradId, glowId }: {
  x: number, kind: 'user' | 'check', progress: MotionValue<number>, colors: Palette,
  gradId: string, bezelGradId: string, glowId: string
}) {
  // Sturdy balanced cylinder proportions with a true slightly foreshortened circular head (no vertical stretching).
  const rx = 47
  const bodyTop = -172
  const bodyBot = -46
  const headRy = 42
  const diskRx = 36
  const diskRy = 32
  const active = useTransform(progress, activeAmount)
  const haloOpacity = useTransform(active, v => v * 0.65)

  return <g transform={`translate(${x} 0)`}>
    {/* Soft base contact shadow ring */}
    <ellipse cx="0" cy={bodyBot + 4} rx={rx + 5} ry="21" fill={colors.shadow} opacity=".11"/>
    <ellipse cx="0" cy={bodyBot + 2} rx={rx + 1} ry="18" fill={colors.shadow} opacity=".10"/>
    {/* Cylindrical pillar body */}
    <path d={`M${-rx} ${bodyTop}V${bodyBot}A${rx} 19 0 0 0 ${rx} ${bodyBot}V${bodyTop}Z`}
      fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.2" strokeLinejoin="round"/>
    {/* Subtle vertical specular sheen line on cylinder */}
    <line x1={-rx * 0.42} y1={bodyTop + headRy + 4} x2={-rx * 0.42} y2={bodyBot + 14}
      stroke={colors.plinthRim} strokeWidth="2.4" strokeLinecap="round" opacity=".45"/>
    {/* Angled circular top bezel housing */}
    <ellipse cx="0" cy={bodyTop} rx={rx} ry={headRy} fill={`url(#${bezelGradId})`} stroke={colors.outline} strokeWidth="2.2"/>
    <ellipse cx="0" cy={bodyTop} rx={rx - 3.5} ry={headRy - 3} fill="none" stroke={colors.plinthRim} strokeWidth="1.2" opacity=".65"/>
    {/* Inner idle screen disk */}
    <ellipse cx="0" cy={bodyTop} rx={diskRx} ry={diskRy} fill={colors.diskIdle} stroke={colors.outline} strokeWidth="1.5"/>
    {/* Active dark slate screen overlay */}
    <motion.ellipse cx="0" cy={bodyTop} rx={diskRx} ry={diskRy} fill={colors.diskActive} style={{ opacity: active }}/>
    {/* Soft blurred neon green outer ring halo when verified */}
    <motion.ellipse cx="0" cy={bodyTop} rx={diskRx + 0.5} ry={diskRy + 0.5} fill="none"
      stroke={colors.lamp} strokeWidth="4.5" filter={`url(#${glowId})`} style={{ opacity: haloOpacity }}/>
    {/* Crisp subtle green outer ring glow when verified */}
    <motion.ellipse cx="0" cy={bodyTop} rx={diskRx} ry={diskRy} fill="none" stroke={colors.activeLamp} strokeWidth="2.2" style={{ opacity: active }}/>
    {/* Subtle curved glass reflection arc on upper-left of screen */}
    <path d={`M${-diskRx * 0.68} ${bodyTop - diskRy * 0.42}A${diskRx * 0.78} ${diskRy * 0.78} 0 0 1 ${diskRx * 0.18} ${bodyTop - diskRy * 0.74}`}
      fill="none" stroke={colors.plinthRim} strokeWidth="2.2" strokeLinecap="round" opacity=".28"/>

    {/* Icon inside bollard head */}
    {kind === 'user' ? <g transform={`translate(0 ${bodyTop})`}>
      <circle cy="-8" r="8.8" fill={colors.iconIdle}/>
      <path d="M-17 14A17 13 0 0 1 17 14A26 9 0 0 1-17 14Z" fill={colors.iconIdle}/>
      <motion.g style={{ opacity: active }}>
        <circle cy="-8" r="8.8" fill={colors.iconActive}/>
        <path d="M-17 14A17 13 0 0 1 17 14A26 9 0 0 1-17 14Z" fill={colors.iconActive}/>
      </motion.g>
    </g> : <g transform={`translate(0 ${bodyTop})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-14 1L-4 11L15-9" stroke={colors.iconIdle} strokeWidth="5.8"/>
      <motion.path d="M-14 1L-4 11L15-9" stroke={colors.lamp} strokeWidth="7" filter={`url(#${glowId})`} style={{ opacity: haloOpacity }}/>
      <motion.path d="M-14 1L-4 11L15-9" stroke={colors.activeLamp} strokeWidth="5.8" style={{ opacity: active }}/>
    </g>}
  </g>
}

function FloorChevrons({ progress, colors, glowId }: { progress: MotionValue<number>, colors: Palette, glowId: string }) {
  // Ordered bottom → middle → top so the animated wave flows toward the gate.
  const positions = [94, 72, 50]
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {positions.map((y, index) => <Chevron key={y} y={y} index={index} progress={progress} colors={colors} glowId={glowId}/>)}
  </g>
}

function Chevron({ y, index, progress, colors, glowId }: {
  y: number, index: number, progress: MotionValue<number>, colors: Palette, glowId: string
}) {
  // Isometric floor slope matches BasePlate (14 / 27 ≈ 0.52)
  const d = `M-27 ${y + 14}L0 ${y}L27 ${y + 14}`
  const opacity = useTransform(progress, p => {
    const wave = (p * 3.4) % 1
    const target = index * .28
    const dist = Math.min(Math.abs(wave - target), 1 - Math.abs(wave - target))
    if (dist > .28) return 0
    const intensity = 1 - dist / .28
    return activeAmount(p) > .3 ? intensity : intensity * .65
  })
  const haloOpacity = useTransform(opacity, v => v * 0.55)
  return <>
    <path d={d} stroke={colors.chevronIdle} strokeWidth="6.5"/>
    <motion.path d={d} stroke={colors.lamp} strokeWidth="8.5" filter={`url(#${glowId})`} style={{ opacity: haloOpacity }}/>
    <motion.path d={d} stroke={colors.activeLamp} strokeWidth="6.2" style={{ opacity }}/>
  </>
}

const cycleDuration = 4400

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.85 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type AccessControlProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function AccessControl({ theme = 'system', paused = false, style, ...props }: AccessControlProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused
  const uid = useId().replace(/:/g, '')
  const gradId = `ac-bollard-${uid}`
  const bezelGradId = `ac-bezel-${uid}`
  const plinthSideGradId = `ac-plinth-side-${uid}`
  const plinthTopGradId = `ac-plinth-top-${uid}`
  const gateGradId = `ac-gate-${uid}`
  const glowId = `ac-glow-${uid}`

  // Initial frame shows the gate mid-cycle (active verified state, slightly open)
  const progress = useMotionValue(.56)
  const hovering = useMotionValue(0)

  const plinthHalf = 118
  const plinthRx = 56
  const plinthRy = 38
  const plinthY = -44
  const plinthH = 22
  const plinthTopPath = `M${-plinthHalf} ${plinthY - plinthRy}H${plinthHalf}A${plinthRx} ${plinthRy} 0 0 1 ${plinthHalf} ${plinthY + plinthRy}H${-plinthHalf}A${plinthRx} ${plinthRy} 0 0 1 ${-plinthHalf} ${plinthY - plinthRy}Z`
  const plinthInnerRim = `M${-plinthHalf} ${plinthY - plinthRy + 4}H${plinthHalf}A${plinthRx - 5} ${plinthRy - 4} 0 0 1 ${plinthHalf} ${plinthY + plinthRy - 4}H${-plinthHalf}A${plinthRx - 5} ${plinthRy - 4} 0 0 1 ${-plinthHalf} ${plinthY - plinthRy + 4}Z`
  const plinthSidePath = `M${-plinthHalf - plinthRx} ${plinthY}V${plinthY + plinthH}A${plinthRx} ${plinthRy} 0 0 0 ${-plinthHalf} ${plinthY + plinthRy + plinthH}H${plinthHalf}A${plinthRx} ${plinthRy} 0 0 0 ${plinthHalf + plinthRx} ${plinthY + plinthH}V${plinthY}Z`

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric access control turnstile gate with animated verification"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={gradId} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0%" stopColor={colors.bollardMid}/>
        <stop offset="26%" stopColor={colors.bollardLight}/>
        <stop offset="56%" stopColor={colors.bollardMid}/>
        <stop offset="86%" stopColor={colors.bollardShade}/>
        <stop offset="100%" stopColor={colors.bollardMid}/>
      </linearGradient>
      <linearGradient id={bezelGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.ringLight}/>
        <stop offset="100%" stopColor={colors.ringShade}/>
      </linearGradient>
      <linearGradient id={plinthSideGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.plinthSideMid}/>
        <stop offset="32%" stopColor={colors.plinthSideLight}/>
        <stop offset="72%" stopColor={colors.plinthSideMid}/>
        <stop offset="100%" stopColor={colors.plinthSideDark}/>
      </linearGradient>
      <linearGradient id={plinthTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthTopLight}/>
        <stop offset="100%" stopColor={colors.plinthTopShade}/>
      </linearGradient>
      <linearGradient id={gateGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.gateBodyTop}/>
        <stop offset="100%" stopColor={colors.gateBodyBot}/>
      </linearGradient>
      <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="3.4"/>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="access-control-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={278} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Guiding floor chevrons pointing toward the gate */}
      <FloorChevrons progress={progress} colors={colors} glowId={glowId}/>
      {/* Soft contact shadow under the mounting plinth */}
      <rect x={-plinthHalf - plinthRx - 6} y={plinthY + plinthH - 16} width={(plinthHalf + plinthRx + 6) * 2} height="64" rx="32" fill={colors.shadow} opacity={colors === dark ? '.22' : '.08'}/>
      {/* Flat-sided stadium mounting plinth */}
      <g stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round">
        <path fill={`url(#${plinthSideGradId})`} d={plinthSidePath}/>
        <path fill={`url(#${plinthTopGradId})`} d={plinthTopPath}/>
        <path fill="none" stroke={colors.plinthRim} strokeWidth="1.25" opacity=".6" d={plinthInnerRim}/>
      </g>
      {/* Animated swing gate flaps between the bollards */}
      <SwingGate side="left" progress={progress} colors={colors} gateGradId={gateGradId} glowId={glowId}/>
      <SwingGate side="right" progress={progress} colors={colors} gateGradId={gateGradId} glowId={glowId}/>
      {/* Left & right cylindrical bollards with user & checkmark displays */}
      <Bollard x={-118} kind="user" progress={progress} colors={colors} gradId={gradId} bezelGradId={bezelGradId} glowId={glowId}/>
      <Bollard x={118} kind="check" progress={progress} colors={colors} gradId={gradId} bezelGradId={bezelGradId} glowId={glowId}/>
    </motion.g>
  </svg>
}
