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

const proj = (a: number, b: number, c = 0): Point => [a + b, (a - b) * slope - c]
const pt = (a: number, b: number, c = 0) => {
  const [x, y] = proj(a, b, c)
  return `${x.toFixed(2)} ${y.toFixed(2)}`
}
const fmt = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`

const light = {
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#4a525e'],
  pinstripe: '#c5ccd6',
  shadow: '#2b323b',
  outline: '#343B44',
  plinthTopLight: '#f6f8fb',
  plinthTopShade: '#e5ebf2',
  plinthLeft: '#e2e7ef',
  plinthRight: '#cbd3de',
  frameTopLight: '#ffffff',
  frameTopShade: '#edf1f6',
  frameLeftLight: '#f8fafc',
  frameLeftShade: '#e9eef4',
  frameRightLight: '#dfe5ee',
  frameRightShade: '#c6cfd9',
  bevelHi: '#ffffff',
  canvasBg: '#ffffff',
  noiseDot: '#b6c0ce',
  skyTop: '#f8fafd',
  skyBot: '#edf2f8',
  sunFill: '#343B44',
  sunRim: '#55606e',
  mtnBack: '#cfd7e3',
  mtnFront: '#9aa6b8',
  mtnShade: '#7d8a9c',
  rollerStops: ['#ffffff', '#eef2f7', '#d4dce6', '#b8c2cf'],
  rollerCap: '#cfd7e2',
  yokeWire: '#5e6875',
  handleHi: '#5a6473',
  handleMid: '#343B44',
  handleDark: '#20252c',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#b4bcc8'],
  pinstripe: '#606060',
  shadow: '#14171c',
  outline: '#c4cbd6',
  plinthTopLight: '#424852',
  plinthTopShade: '#343942',
  plinthLeft: '#323740',
  plinthRight: '#24282f',
  frameTopLight: '#4f5662',
  frameTopShade: '#3e444f',
  frameLeftLight: '#434a55',
  frameLeftShade: '#343a44',
  frameRightLight: '#333942',
  frameRightShade: '#242830',
  bevelHi: '#747e8e',
  canvasBg: '#232830',
  noiseDot: '#555f6e',
  skyTop: '#2c323c',
  skyBot: '#21262e',
  sunFill: '#e6ebf2',
  sunRim: '#ffffff',
  mtnBack: '#46505e',
  mtnFront: '#647082',
  mtnShade: '#4f5a6b',
  rollerStops: ['#b6c0ce', '#8d97a6', '#67707e', '#4c535f'],
  rollerCap: '#596270',
  yokeWire: '#9ea8b8',
  handleHi: '#5a6473',
  handleMid: '#343B44',
  handleDark: '#1c2026',
  lamp: '#00ff66',
  activeLamp: '#66ff99'
}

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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 2.1 }: {
  aC: number, bC: number, ha: number, hb: number, c0: number, c1: number, r: number,
  top: string, left: string, right: string, outline: string, strokeWidth?: number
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

  return <g stroke={outline} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round">
    <path fill={left} stroke="none" d={leftWall}/>
    <path fill={right} stroke="none" d={rightWall}/>
    <path fill="none" d={outerRim}/>
    <path fill={top} d={buildTopLoop(c1)}/>
  </g>
}

// Build mathematically exact tangent-continuous 3D cylindrical paint roller drum along the a-axis
function buildRollerDrum(halfLen: number, radius: number, bC: number, cC: number) {
  const phiTop = Math.atan(1 / (2 * slope))
  const phiBot = phiTop + Math.PI
  const steps = 20

  const ringPt = (a: number, phi: number): Point =>
    proj(a, bC + radius * Math.cos(phi), cC + radius * Math.sin(phi))

  // Left outer silhouette arc (phiTop -> phiBot)
  const leftArc: Point[] = []
  for (let i = 0; i <= steps; i++) {
    leftArc.push(ringPt(-halfLen, phiTop + (Math.PI * i) / steps))
  }
  // Right inner arc (phiBot -> phiTop) to close barrel cleanly
  const rightInnerArc: Point[] = []
  for (let i = 0; i <= steps; i++) {
    rightInnerArc.push(ringPt(halfLen, phiBot - (Math.PI * i) / steps))
  }

  const barrelPts = [...leftArc, ...rightInnerArc]
  const barrelPath = `M${fmt(barrelPts[0])}` + barrelPts.slice(1).map(p => `L${fmt(p)}`).join('') + 'Z'

  // Full visible right end-cap ellipse at a = +halfLen
  const capSteps = 28
  const capPts: Point[] = []
  for (let i = 0; i < capSteps; i++) {
    capPts.push(ringPt(halfLen, (Math.PI * 2 * i) / capSteps))
  }
  const rightCapPath = `M${fmt(capPts[0])}` + capPts.slice(1).map(p => `L${fmt(p)}`).join('') + 'Z'

  // Specular highlight stripe along the front-upper ridge of the roller drum
  const phiHi = phiTop + 0.55
  const highlightLine = `M${fmt(ringPt(-halfLen + 6, phiHi))}L${fmt(ringPt(halfLen - 6, phiHi))}`

  return { barrelPath, rightCapPath, highlightLine }
}

// Deterministic dotted diffusion pixel-noise grid inside the canvas [-66..66] x [-52..52]
const NOISE_DOTS: readonly { x: number, y: number, r: number, o: number }[] = (() => {
  const dots: { x: number, y: number, r: number, o: number }[] = []
  const cols = 11
  const rows = 9
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const seed = ((r * 31 + c * 17 + r * c * 7) % 13) / 13
      dots.push({
        x: -60 + c * 12,
        y: -48 + r * 12,
        r: 1.3 + seed * 1.4,
        o: 0.35 + seed * 0.45
      })
    }
  }
  return dots
})()

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

const cycleDuration = 5200

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

// Normalized roller vertical travel t in [0, 1] (0 = top of canvas, 1 = bottom of canvas)
function sampleRoll(p: number) {
  if (p < 0.08) return 0
  if (p < 0.56) return easeInOut((p - 0.08) / 0.48)
  if (p < 0.78) return 1
  if (p < 0.94) return 1 - easeInOut((p - 0.78) / 0.16)
  return 0
}

export type ImageGenerationProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

// Canvas & easel geometry constants
const EASEL_BC = 14
const EASEL_HA = 84
const EASEL_HB = 12
const EASEL_C0 = 14
const EASEL_C1 = 156
const EASEL_FACE_B = EASEL_BC - EASEL_HB // b = 2
const CANVAS_CMID = (EASEL_C0 + EASEL_C1) / 2 // 85
const CANVAS_HALF_H = 59 // v in [-59, +59], height = 118
const ROLLER_R = 10.5
const ROLLER_HALF_LEN = 66
const ROLLER_B = EASEL_FACE_B - ROLLER_R - 1 // sits flush in front of canvas face
const ROLLER_C_TOP = CANVAS_CMID + CANVAS_HALF_H // top of canvas opening

const ROLLER_DRUM = buildRollerDrum(ROLLER_HALF_LEN, ROLLER_R, ROLLER_B, ROLLER_C_TOP)

export default function ImageGeneration({ theme = 'system', paused = false, style, ...props }: ImageGenerationProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start mid-roll revealing the sun & upper mountain peaks above the glowing neon green seam
  const progress = useMotionValue(0.36)
  const hovering = useMotionValue(0)

  // Reveal height in canvas face coordinates (0..118)
  const revealHeight = useTransform(progress, p => sampleRoll(p) * (CANVAS_HALF_H * 2))
  // Moving vertical offset (0..118) shared identically by the scan seam and 3D paint roller
  const rollOffsetY = useTransform(progress, p => sampleRoll(p) * (CANVAS_HALF_H * 2))
  const rollerTransform = useTransform(rollOffsetY, dy => `matrix(1, 0, 0, 1, 0, ${dy.toFixed(2)})`)
  const seamTransform = useTransform(rollOffsetY, dy => `matrix(1, 0, 0, 1, 0, ${(-CANVAS_HALF_H + dy).toFixed(2)})`)

  // Neon green generation seam glows brightly during downward generation roll
  const seamOpacity = useTransform(progress, p => {
    if (p < 0.08 || p >= 0.64) return 0
    if (p < 0.14) return easeInOut((p - 0.08) / 0.06)
    if (p < 0.54) return 1
    return 1 - easeInOut((p - 0.54) / 0.10)
  })
  const seamHaloOpacity = useTransform(seamOpacity, v => v * 0.72)

  // Plinth contact shadow & bevel rim
  const plinthShadow = (() => {
    const a0 = -100, a1 = 100, b0 = EASEL_BC - 30, b1 = EASEL_BC + 30, r = 12
    return `M${pt(a0 + r, b0, -1)}L${pt(a1 - r, b0, -1)}Q${pt(a1, b0, -1)} ${pt(a1, b0 + r, -1)}
      L${pt(a1, b1 - r, -1)}Q${pt(a1, b1, -1)} ${pt(a1 - r, b1, -1)}
      L${pt(a0 + r, b1, -1)}Q${pt(a0, b1, -1)} ${pt(a0, b1 - r, -1)}
      L${pt(a0, b0 + r, -1)}Q${pt(a0, b0, -1)} ${pt(a0 + r, b0, -1)}Z`
  })()

  // Front-left face origin for isometric shear matrix(1, slope, 0, 1, faceX, faceY)
  const [faceX, faceY] = proj(0, EASEL_FACE_B, CANVAS_CMID)

  // Wire yoke & charcoal handle anchor coordinates at c = ROLLER_C_TOP
  const yokeP0 = proj(ROLLER_HALF_LEN, ROLLER_B, ROLLER_C_TOP)
  const yokeP1 = proj(ROLLER_HALF_LEN + 11, ROLLER_B, ROLLER_C_TOP)
  const yokeP2 = proj(ROLLER_HALF_LEN + 11, ROLLER_B - 24, ROLLER_C_TOP - 4)
  const yokeP3 = proj(0, ROLLER_B - 24, ROLLER_C_TOP - 6)
  const yokeP4 = proj(0, ROLLER_B - 38, ROLLER_C_TOP - 10)
  const handleStart = yokeP4
  const handleEnd = proj(0, ROLLER_B - 76, ROLLER_C_TOP - 22)

  const yokePath = `M${fmt(yokeP0)}L${fmt(yokeP1)}L${fmt(yokeP2)}L${fmt(yokeP3)}L${fmt(yokeP4)}`
  const handleLine = `M${fmt(handleStart)}L${fmt(handleEnd)}`

  // Unique SVG defs IDs
  const plinthTopGradId = `ig-plinth-top-${uid}`
  const frameTopGradId = `ig-frame-top-${uid}`
  const frameLeftGradId = `ig-frame-left-${uid}`
  const frameRightGradId = `ig-frame-right-${uid}`
  const skyGradId = `ig-sky-${uid}`
  const rollerGradId = `ig-roller-${uid}`
  const handleGradId = `ig-handle-${uid}`
  const glowId = `ig-glow-${uid}`
  const shadowBlurId = `ig-shadow-${uid}`
  const canvasClipId = `ig-canvas-clip-${uid}`
  const revealClipId = `ig-reveal-clip-${uid}`

  return <svg viewBox="0 0 660 611" fill="none" role="img"
    aria-label="Isometric animated image generation easel with paint roller revealing a mountain and sun landscape"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={plinthTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthTopLight}/>
        <stop offset="100%" stopColor={colors.plinthTopShade}/>
      </linearGradient>
      <linearGradient id={frameTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.frameTopLight}/>
        <stop offset="100%" stopColor={colors.frameTopShade}/>
      </linearGradient>
      <linearGradient id={frameLeftGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.frameLeftLight}/>
        <stop offset="100%" stopColor={colors.frameLeftShade}/>
      </linearGradient>
      <linearGradient id={frameRightGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.frameRightLight}/>
        <stop offset="100%" stopColor={colors.frameRightShade}/>
      </linearGradient>
      <linearGradient id={skyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.skyTop}/>
        <stop offset="100%" stopColor={colors.skyBot}/>
      </linearGradient>
      <linearGradient id={rollerGradId} x1="0%" y1="0%" x2="32%" y2="100%">
        <stop offset="0%" stopColor={colors.rollerStops[0]}/>
        <stop offset="35%" stopColor={colors.rollerStops[1]}/>
        <stop offset="72%" stopColor={colors.rollerStops[2]}/>
        <stop offset="100%" stopColor={colors.rollerStops[3]}/>
      </linearGradient>
      <linearGradient id={handleGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.handleHi}/>
        <stop offset="48%" stopColor={colors.handleMid}/>
        <stop offset="100%" stopColor={colors.handleDark}/>
      </linearGradient>
      <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="3.4"/>
      </filter>
      <filter id={shadowBlurId} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3"/>
      </filter>
      <clipPath id={canvasClipId}>
        <rect x="-72" y={-CANVAS_HALF_H} width="144" height={CANVAS_HALF_H * 2} rx="8"/>
      </clipPath>
      <clipPath id={revealClipId}>
        <motion.rect x="-74" y={-CANVAS_HALF_H - 1} width="148" height={revealHeight}/>
      </clipPath>
    </defs>

    {running && <Clock progress={progress} hovering={hovering}/>}

    <motion.g className="image-generation-art" transform="translate(330 398)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Soft blurred contact shadow beneath plinth */}
      <path d={plinthShadow} fill={colors.shadow} filter={`url(#${shadowBlurId})`}
        opacity={colors === dark ? '.28' : '.11'}/>

      {/* Centered mounting plinth */}
      <RoundedBox aC={0} bC={EASEL_BC} ha={96} hb={26} c0={0} c1={EASEL_C0} r={10}
        top={`url(#${plinthTopGradId})`} left={colors.plinthLeft} right={colors.plinthRight}
        outline={colors.outline} strokeWidth={2.1}/>

      {/* Upright thin rounded isometric canvas easel */}
      <RoundedBox aC={0} bC={EASEL_BC} ha={EASEL_HA} hb={EASEL_HB} c0={EASEL_C0} c1={EASEL_C1} r={10}
        top={`url(#${frameTopGradId})`} left={`url(#${frameLeftGradId})`} right={`url(#${frameRightGradId})`}
        outline={colors.outline} strokeWidth={2.1}/>

      {/* Front-left canvas face with two clipped reveal layers */}
      <g transform={`matrix(1 ${slope} 0 1 ${faceX.toFixed(2)} ${faceY.toFixed(2)})`}>
        {/* Recessed canvas backing */}
        <rect x="-72" y={-CANVAS_HALF_H} width="144" height={CANVAS_HALF_H * 2} rx="8" fill={colors.canvasBg}/>

        <g clipPath={`url(#${canvasClipId})`}>
          {/* Layer 1 (below roller): faint dotted diffusion pixel-noise grid */}
          {NOISE_DOTS.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={colors.noiseDot} opacity={d.o}/>
          ))}

          {/* Layer 2 (above roller): crisp vector mountain & charcoal sun landscape */}
          <g clipPath={`url(#${revealClipId})`}>
            <rect x="-74" y={-CANVAS_HALF_H - 2} width="148" height={CANVAS_HALF_H * 2 + 4}
              fill={`url(#${skyGradId})`}/>
            {/* Bold charcoal sun disc */}
            <circle cx="38" cy="-26" r="15.5" fill={colors.sunFill} stroke={colors.outline} strokeWidth="1.6"/>
            <path d="M29 -34A12 12 0 0 1 44 -35" fill="none" stroke={colors.sunRim}
              strokeWidth="1.6" strokeLinecap="round" opacity=".5"/>

            {/* Back layered mountain peak */}
            <path d="M-12 60L30 -4L74 60Z" fill={colors.mtnBack} stroke={colors.outline}
              strokeWidth="2" strokeLinejoin="round"/>

            {/* Front layered mountain peak + right shaded facet */}
            <path d="M-74 60L-18 -17L42 60Z" fill={colors.mtnFront} stroke={colors.outline}
              strokeWidth="2" strokeLinejoin="round"/>
            <path d="M-18 -17L-4 60L42 60Z" fill={colors.mtnShade} opacity=".55"/>
            <path d="M-74 60L-18 -17L42 60" fill="none" stroke={colors.outline}
              strokeWidth="2" strokeLinejoin="round"/>
          </g>

          {/* Crisp neon green generation scan seam along the roller edge */}
          <motion.g style={{ transform: seamTransform }}>
            <motion.line x1="-74" y1="0" x2="74" y2="0" stroke={colors.lamp} strokeWidth="6.5"
              filter={`url(#${glowId})`} style={{ opacity: seamHaloOpacity }}/>
            <motion.line x1="-74" y1="0" x2="74" y2="0" stroke={colors.activeLamp} strokeWidth="2.4"
              style={{ opacity: seamOpacity }}/>
          </motion.g>
        </g>

        {/* Crisp outer canvas bezel frame */}
        <rect x="-72" y={-CANVAS_HALF_H} width="144" height={CANVAS_HALF_H * 2} rx="8"
          fill="none" stroke={colors.outline} strokeWidth="2.1"/>
      </g>

      {/* 3D cylindrical paint roller + metal wire yoke + charcoal grip handle */}
      <motion.g style={{ transform: rollerTransform }}>
        {/* Soft cast shadow of the roller drum onto the canvas */}
        <path d={ROLLER_DRUM.barrelPath} transform="translate(3 6)" fill={colors.shadow} opacity=".14"/>

        {/* 3D cylindrical roller drum (exact tangent silhouette) */}
        <path d={ROLLER_DRUM.barrelPath} fill={`url(#${rollerGradId})`}
          stroke={colors.outline} strokeWidth="2" strokeLinejoin="round"/>
        <path d={ROLLER_DRUM.highlightLine} stroke={colors.bevelHi} strokeWidth="3.2"
          strokeLinecap="round" opacity=".72"/>
        {/* Visible right circular end-cap */}
        <path d={ROLLER_DRUM.rightCapPath} fill={colors.rollerCap}
          stroke={colors.outline} strokeWidth="2" strokeLinejoin="round"/>
        <circle cx={yokeP0[0]} cy={yokeP0[1]} r="3.4" fill={colors.outline}/>

        {/* Angled metal wire yoke arm */}
        <path d={yokePath} fill="none" stroke={colors.outline} strokeWidth="6.4"
          strokeLinecap="round" strokeLinejoin="round"/>
        <path d={yokePath} fill="none" stroke={colors.yokeWire} strokeWidth="2.8"
          strokeLinecap="round" strokeLinejoin="round"/>

        {/* Dark charcoal cylindrical grip handle projecting toward front-left */}
        <path d={handleLine} fill="none" stroke={colors.outline} strokeWidth="16.5"
          strokeLinecap="round"/>
        <path d={handleLine} fill="none" stroke={`url(#${handleGradId})`} strokeWidth="12.5"
          strokeLinecap="round"/>
        {/* Subtle specular highlight along top edge of charcoal grip */}
        <line x1={handleStart[0] - 2} y1={handleStart[1] - 3} x2={handleEnd[0] - 2} y2={handleEnd[1] - 3}
          stroke={colors.bevelHi} strokeWidth="2.2" strokeLinecap="round" opacity=".28"/>
        {/* Crisp rounded grip end-cap highlight */}
        <circle cx={handleEnd[0]} cy={handleEnd[1]} r="5.6" fill={colors.handleMid}
          stroke={colors.outline} strokeWidth="1.6"/>
      </motion.g>
    </motion.g>
  </svg>
}
