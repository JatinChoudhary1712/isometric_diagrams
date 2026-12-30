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
  plinthTop: '#f1f3f6',
  plinthSide: '#d7dce3',
  bollardLight: '#ffffff',
  bollardMid: '#f2f4f7',
  bollardShade: '#d8dde4',
  ring: '#ffffff',
  diskIdle: '#ebeff3',
  diskActive: '#3e4550',
  iconIdle: '#5a626d',
  iconActive: '#d6dbe2',
  gateBody: '#4d5561',
  gateTop: '#67707d',
  gateStripIdle: '#b0b7c2',
  chevronIdle: '#b4bbc5',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  plinthTop: '#363636',
  plinthSide: '#242424',
  bollardLight: '#464646',
  bollardMid: '#373737',
  bollardShade: '#252525',
  ring: '#3f3f3f',
  diskIdle: '#262a30',
  diskActive: '#1a1e23',
  iconIdle: '#9ca3ad',
  iconActive: '#e6eaef',
  gateBody: '#525964',
  gateTop: '#6c7480',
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

function SwingGate({ side, progress, colors }: {
  side: 'left' | 'right', progress: MotionValue<number>, colors: Palette
}) {
  const isLeft = side === 'left'
  // Hinge anchored safely inside the bollard cylinder (inner edge is ±71).
  const pivotX = isLeft ? -82 : 82
  const ledOpacity = useTransform(progress, activeAmount)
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
    <motion.path d={flapD} fill={colors.gateBody} stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round"/>
    <motion.path d={rimD} fill={colors.gateTop} opacity=".7"/>
    {/* Inner edge indicator strip (lights bright green when granted) */}
    <motion.rect x={stripX} y="-13" width="5" height="26" rx="2.5" fill={colors.gateStripIdle}/>
    <motion.rect x={stripX} y="-13" width="5" height="26" rx="2.5" fill={colors.activeLamp} style={{ opacity: ledOpacity }}/>
  </g>
}

function Bollard({ x, kind, progress, colors, gradId }: {
  x: number, kind: 'user' | 'check', progress: MotionValue<number>, colors: Palette, gradId: string
}) {
  // Sturdy balanced cylinder proportions with a true slightly foreshortened circular head (no vertical stretching).
  const rx = 47
  const bodyTop = -172
  const bodyBot = -46
  const headRy = 42
  const diskRx = 36
  const diskRy = 32
  const active = useTransform(progress, activeAmount)

  return <g transform={`translate(${x} 0)`}>
    {/* Soft base shadow ring */}
    <ellipse cx="0" cy={bodyBot + 3} rx={rx + 3} ry="18" fill={colors.shadow} opacity=".09"/>
    {/* Cylindrical pillar body */}
    <path d={`M${-rx} ${bodyTop}V${bodyBot}A${rx} 19 0 0 0 ${rx} ${bodyBot}V${bodyTop}Z`}
      fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.2" strokeLinejoin="round"/>
    {/* Angled circular top bezel housing */}
    <ellipse cx="0" cy={bodyTop} rx={rx} ry={headRy} fill={colors.ring} stroke={colors.outline} strokeWidth="2.2"/>
    {/* Inner idle screen disk */}
    <ellipse cx="0" cy={bodyTop} rx={diskRx} ry={diskRy} fill={colors.diskIdle} stroke={colors.outline} strokeWidth="1.5"/>
    {/* Active dark slate screen overlay */}
    <motion.ellipse cx="0" cy={bodyTop} rx={diskRx} ry={diskRy} fill={colors.diskActive} style={{ opacity: active }}/>
    {/* Crisp subtle green outer ring glow when verified */}
    <motion.ellipse cx="0" cy={bodyTop} rx={diskRx} ry={diskRy} fill="none" stroke={colors.lamp} strokeWidth="2.4" style={{ opacity: active }}/>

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
      <motion.path d="M-14 1L-4 11L15-9" stroke={colors.activeLamp} strokeWidth="6" style={{ opacity: active }}/>
    </g>}
  </g>
}

function FloorChevrons({ progress, colors }: { progress: MotionValue<number>, colors: Palette }) {
  // Ordered bottom → middle → top so the animated wave flows toward the gate.
  const positions = [94, 72, 50]
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {positions.map((y, index) => <Chevron key={y} y={y} index={index} progress={progress} colors={colors}/>)}
  </g>
}

function Chevron({ y, index, progress, colors }: {
  y: number, index: number, progress: MotionValue<number>, colors: Palette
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
  return <>
    <path d={d} stroke={colors.chevronIdle} strokeWidth="6.5"/>
    <motion.path d={d} stroke={colors.lamp} strokeWidth="6.5" style={{ opacity }}/>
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
  const gradId = `bollard-grad-${uid}`

  // Initial frame shows the gate mid-cycle (active verified state, slightly open)
  const progress = useMotionValue(.56)
  const hovering = useMotionValue(0)

  const plinthHalf = 118
  const plinthRx = 56
  const plinthRy = 38
  const plinthY = -44
  const plinthH = 22
  const plinthTopPath = `M${-plinthHalf} ${plinthY - plinthRy}H${plinthHalf}A${plinthRx} ${plinthRy} 0 0 1 ${plinthHalf} ${plinthY + plinthRy}H${-plinthHalf}A${plinthRx} ${plinthRy} 0 0 1 ${-plinthHalf} ${plinthY - plinthRy}Z`
  const plinthSidePath = `M${-plinthHalf - plinthRx} ${plinthY}V${plinthY + plinthH}A${plinthRx} ${plinthRy} 0 0 0 ${-plinthHalf} ${plinthY + plinthRy + plinthH}H${plinthHalf}A${plinthRx} ${plinthRy} 0 0 0 ${plinthHalf + plinthRx} ${plinthY + plinthH}V${plinthY}Z`

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric access control turnstile gate with animated verification"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={gradId} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0%" stopColor={colors.bollardMid}/>
        <stop offset="34%" stopColor={colors.bollardLight}/>
        <stop offset="76%" stopColor={colors.bollardMid}/>
        <stop offset="100%" stopColor={colors.bollardShade}/>
      </linearGradient>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="access-control-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={278} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Guiding floor chevrons pointing toward the gate */}
      <FloorChevrons progress={progress} colors={colors}/>
      {/* Soft contact shadow under the mounting plinth */}
      <rect x={-plinthHalf - plinthRx - 2} y={plinthY + plinthH - 18} width={(plinthHalf + plinthRx + 2) * 2} height="60" rx="30" fill={colors.shadow} opacity=".07"/>
      {/* Flat-sided stadium mounting plinth */}
      <g stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round">
        <path fill={colors.plinthSide} d={plinthSidePath}/>
        <path fill={colors.plinthTop} d={plinthTopPath}/>
      </g>
      {/* Animated swing gate flaps between the bollards */}
      <SwingGate side="left" progress={progress} colors={colors}/>
      <SwingGate side="right" progress={progress} colors={colors}/>
      {/* Left & right cylindrical bollards with user & checkmark displays */}
      <Bollard x={-118} kind="user" progress={progress} colors={colors} gradId={gradId}/>
      <Bollard x={118} kind="check" progress={progress} colors={colors} gradId={gradId}/>
    </motion.g>
  </svg>
}
