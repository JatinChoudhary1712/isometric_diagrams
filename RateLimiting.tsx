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
  chuteTrack: '#e3e7ed',
  chuteEdge: '#aeb6c2',
  chuteSlot: '#8f98a6',
  plinthTop: '#cfd5dd',
  plinthSide: '#bcc3ce',
  bodyTop: '#ffffff',
  bodyLeft: '#f7f9fb',
  bodyLeftLo: '#e8ecf2',
  bodyRight: '#e1e5eb',
  bodyRightLo: '#ccd2dc',
  accentBar: '#b6bec9',
  collarTop: '#e3e7ed',
  collarHi: '#f1f4f8',
  collarSide: '#c3cad4',
  collarLo: '#aab3c0',
  glassBg: '#f4f7fa',
  glassBgLo: '#dde3ec',
  glassHighlight: '#ffffff',
  lidTop: '#dfe4eb',
  lidHi: '#f0f3f7',
  lidSide: '#bcc3ce',
  lidLo: '#9ea7b4',
  rimHighlight: '#ffffff',
  ballLightHi: '#ffffff',
  ballLightMid: '#eceff3',
  ballLightLo: '#c9cfd8',
  ballDarkHi: '#626a76',
  ballDarkMid: '#434a54',
  ballDarkLo: '#2b3038',
  knobBg: '#e2e6ec',
  knobBar: '#ffffff',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  chuteTrack: '#393e46',
  chuteEdge: '#5b626d',
  chuteSlot: '#1d2127',
  plinthTop: '#363b42',
  plinthSide: '#24272c',
  bodyTop: '#45484f',
  bodyLeft: '#383b42',
  bodyLeftLo: '#2b2e34',
  bodyRight: '#2a2d33',
  bodyRightLo: '#1e2025',
  accentBar: '#6e7580',
  collarTop: '#464b53',
  collarHi: '#5a606a',
  collarSide: '#32363d',
  collarLo: '#202328',
  glassBg: '#2c323c',
  glassBgLo: '#1b1f26',
  glassHighlight: '#cfd6e0',
  lidTop: '#4d535c',
  lidHi: '#626974',
  lidSide: '#343840',
  lidLo: '#21242a',
  rimHighlight: '#6b727d',
  ballLightHi: '#d8dde5',
  ballLightMid: '#aeb5bf',
  ballLightLo: '#777f8b',
  ballDarkHi: '#5a626e',
  ballDarkMid: '#373d47',
  ballDarkLo: '#1e2228',
  knobBg: '#262a31',
  knobBar: '#dfe4eb',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.9 }: {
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

// Packed token balls inside the glass globe (relative to globe center)
const globeBalls: { x: number, y: number, dark?: boolean }[] = [
  // Back / upper row
  { x: -34, y: -20 }, { x: -12, y: -28, dark: true }, { x: 14, y: -26 }, { x: 34, y: -18 },
  // Middle row
  { x: -46, y: 0 }, { x: -22, y: -4 }, { x: 2, y: -4 }, { x: 26, y: -2, dark: true }, { x: 46, y: 2 },
  // Lower middle row
  { x: -36, y: 22, dark: true }, { x: -12, y: 20 }, { x: 14, y: 20 }, { x: 36, y: 22 },
  // Front bottom row
  { x: -22, y: 40 }, { x: 2, y: 42, dark: true }, { x: 24, y: 40 }
]

const bCenter = 24
const chuteStart = -18
const chuteEnd = -114

function TokenBall({ phaseOffset, progress, colors, darkGradId }: {
  phaseOffset: number, progress: MotionValue<number>, colors: Palette, darkGradId: string
}) {
  const transform = useTransform(progress, p => {
    const t = (p + phaseOffset) % 1
    const b = chuteStart + (chuteEnd - chuteStart) * t
    const [x, y] = proj(0, b, 15)
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })
  const opacity = useTransform(progress, p => {
    const t = (p + phaseOffset) % 1
    if (t < .10) return t / .10
    if (t > .86) return Math.max(0, (1 - t) / .14)
    return 1
  })
  return <motion.g style={{ transform, opacity }}>
    <ellipse cx="0" cy="14" rx="14" ry="7" fill={colors.shadow} opacity=".18"/>
    <circle r="15.5" fill={`url(#${darkGradId})`} stroke={colors.outline} strokeWidth="1.6"/>
  </motion.g>
}

function KnobHandle({ progress, colors, glowFilterId }: {
  progress: MotionValue<number>, colors: Palette, glowFilterId: string
}) {
  const rotate = useTransform(progress, p => {
    const step = (p * 2) % 1 // turns smoothly once per token released
    return `rotate(${(step * 180 + 25).toFixed(1)}deg)`
  })
  const ledOpacity = useTransform(progress, p => {
    const step = (p * 2) % 1
    return step < .28 ? 1 - step / .28 : 0
  })
  const ledHaloOpacity = useTransform(ledOpacity, v => v * .55)

  return <>
    <circle r="12.5" fill={colors.knobBg} stroke={colors.outline} strokeWidth="1.8"/>
    <circle r="9.5" fill="none" stroke={colors.rimHighlight} strokeWidth=".9" opacity=".35"/>
    <motion.g style={{ transform: rotate, transformOrigin: '0px 0px' }}>
      <rect x="-11" y="-3.5" width="22" height="7" rx="3.5" fill={colors.knobBar} stroke={colors.outline} strokeWidth="1.6"/>
    </motion.g>
    {/* Tiny bright green rate-limit release indicator beside crank with glow halo */}
    <circle cx="19" cy="-4" r="2.7" fill={colors.lamp} opacity=".45"/>
    <motion.circle cx="19" cy="-4" r="6.2" fill={colors.activeLamp} filter={`url(#${glowFilterId})`}
      style={{ opacity: ledHaloOpacity }}/>
    <motion.circle cx="19" cy="-4" r="3" fill={colors.activeLamp} style={{ opacity: ledOpacity }}/>
  </>
}

const cycleDuration = 3400

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type RateLimitingProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function RateLimiting({ theme = 'system', paused = false, style, ...props }: RateLimitingProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused
  const uid = useId().replace(/:/g, '')
  const lightGradId = `rl-ball-light-${uid}`
  const darkGradId = `rl-ball-dark-${uid}`
  const bodyLeftGradId = `rl-body-left-${uid}`
  const bodyRightGradId = `rl-body-right-${uid}`
  const collarGradId = `rl-collar-${uid}`
  const lidGradId = `rl-lid-${uid}`
  const glassGradId = `rl-glass-bg-${uid}`
  const globeClipId = `rl-globe-clip-${uid}`
  const glowFilterId = `rl-glow-${uid}`

  // Initial position shows 2 tokens neatly spaced on the chute like the reference image
  const progress = useMotionValue(.32)
  const hovering = useMotionValue(0)

  const [globeX, globeY] = proj(0, bCenter, 152)
  const [frontX, frontY] = proj(0, bCenter - 40, 50)
  const [sideX, sideY] = proj(44, bCenter, 50)

  // Gentle jostle inside the globe as tokens dispense
  const ballsY = useTransform(progress, p => {
    const step = (p * 2) % 1
    return step < .18 ? Math.sin(step / .18 * Math.PI) * 2.8 : 0
  })

  const trackHalfA = 20
  const trackR = 11
  const trackPath =
    `M${pt(-trackHalfA + trackR, chuteEnd - 12, 0)}L${pt(trackHalfA - trackR, chuteEnd - 12, 0)}
     Q${pt(trackHalfA, chuteEnd - 12, 0)} ${pt(trackHalfA, chuteEnd - 12 + trackR, 0)}
     L${pt(trackHalfA, chuteStart + 8, 0)}L${pt(-trackHalfA, chuteStart + 8, 0)}
     L${pt(-trackHalfA, chuteEnd - 12 + trackR, 0)}
     Q${pt(-trackHalfA, chuteEnd - 12, 0)} ${pt(-trackHalfA + trackR, chuteEnd - 12, 0)}Z`

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric rate limiting token dispenser with rolling balls"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <radialGradient id={lightGradId} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor={colors.ballLightHi}/>
        <stop offset="55%" stopColor={colors.ballLightMid}/>
        <stop offset="100%" stopColor={colors.ballLightLo}/>
      </radialGradient>
      <radialGradient id={darkGradId} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor={colors.ballDarkHi}/>
        <stop offset="50%" stopColor={colors.ballDarkMid}/>
        <stop offset="100%" stopColor={colors.ballDarkLo}/>
      </radialGradient>
      <linearGradient id={bodyLeftGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyLeft}/>
        <stop offset="100%" stopColor={colors.bodyLeftLo}/>
      </linearGradient>
      <linearGradient id={bodyRightGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.bodyRight}/>
        <stop offset="100%" stopColor={colors.bodyRightLo}/>
      </linearGradient>
      <linearGradient id={collarGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.collarSide}/>
        <stop offset="30%" stopColor={colors.collarHi}/>
        <stop offset="72%" stopColor={colors.collarSide}/>
        <stop offset="100%" stopColor={colors.collarLo}/>
      </linearGradient>
      <linearGradient id={lidGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.lidSide}/>
        <stop offset="30%" stopColor={colors.lidHi}/>
        <stop offset="72%" stopColor={colors.lidSide}/>
        <stop offset="100%" stopColor={colors.lidLo}/>
      </linearGradient>
      <radialGradient id={glassGradId} cx="34%" cy="28%" r="72%">
        <stop offset="0%" stopColor={colors.glassBg}/>
        <stop offset="75%" stopColor={colors.glassBg}/>
        <stop offset="100%" stopColor={colors.glassBgLo}/>
      </radialGradient>
      <clipPath id={globeClipId}>
        <circle r="64.5"/>
      </clipPath>
      <filter id={glowFilterId} x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="2.5" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="rate-limiting-art" transform="translate(330 390)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Layered soft ambient + crisp contact shadow under machine & chute */}
      <path fill={colors.shadow} opacity=".05"
        d={boxFace(-65, bCenter - 60, 0, 69, bCenter - 60, 0, 71, bCenter + 60, 0, -65, bCenter + 60, 0)}/>
      <path fill={colors.shadow} opacity=".09"
        d={boxFace(-58, bCenter - 54, 0, 62, bCenter - 54, 0, 64, bCenter + 54, 0, -58, bCenter + 54, 0)}/>
      {/* Output chute groove track extending toward front-left */}
      <path d={trackPath} fill={colors.chuteTrack} stroke={colors.chuteEdge} strokeWidth="2.1" strokeLinejoin="round"/>
      <path stroke={colors.chuteEdge} strokeWidth="1.5" opacity=".6" d={`M${pt(0, chuteStart, 0)}L${pt(0, chuteEnd + 4, 0)}`}/>
      {/* Base collar plinth */}
      <RoundedBox aC={0} bC={bCenter} ha={54} hb={50} c0={0} c1={16} r={14}
        top={colors.plinthTop} left={colors.plinthTop} right={colors.plinthSide} outline={colors.outline} strokeWidth={1.95}/>
      {/* Dispenser pedestal body with directional shading */}
      <RoundedBox aC={0} bC={bCenter} ha={44} hb={40} c0={16} c1={86} r={11}
        top={colors.bodyTop} left={`url(#${bodyLeftGradId})`} right={`url(#${bodyRightGradId})`} outline={colors.outline} strokeWidth={2}/>
      {/* Front-left face: rotary rate-limit crank & lower chute pocket */}
      <g transform={`translate(${frontX.toFixed(2)} ${frontY.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
        <g transform="translate(-2 -12)">
          <KnobHandle progress={progress} colors={colors} glowFilterId={glowFilterId}/>
        </g>
        {/* Recessed lower chute slot with inner top shadow */}
        <path d="M-16 36V18Q-16 10-8 10H8Q16 10 16 18V36Z" fill={colors.chuteSlot} stroke={colors.outline} strokeWidth="1.5"/>
        <path d="M-14 19Q-14 12-7 12H7Q14 12 14 19" fill="none" stroke={colors.shadow} strokeWidth="2.2" opacity=".28"/>
      </g>
      {/* Right-side decorative vent lines */}
      <g transform={`translate(${sideX.toFixed(2)} ${sideY.toFixed(2)}) matrix(1 ${-slope} 0 1 0 0)`} stroke={colors.accentBar} strokeWidth="4" strokeLinecap="round">
        <line x1="-18" y1="0" x2="18" y2="0"/>
        <line x1="-18" y1="12" x2="10" y2="12"/>
      </g>
      {/* Rolling dark slate tokens metered along the chute */}
      <TokenBall phaseOffset={0} progress={progress} colors={colors} darkGradId={darkGradId}/>
      <TokenBall phaseOffset={.5} progress={progress} colors={colors} darkGradId={darkGradId}/>
      {/* Neck collar ring under the glass dome with cylindrical metallic shading */}
      <g stroke={colors.outline} strokeWidth="1.95" strokeLinejoin="round">
        <path fill={`url(#${collarGradId})`}
          d={`M${(globeX - 46).toFixed(2)} ${(globeY + 56).toFixed(2)}v11a46 21 0 0 0 92 0v-11Z`}/>
        <ellipse cx={globeX} cy={globeY + 56} rx="46" ry="21" fill={colors.collarTop}/>
        <ellipse cx={globeX} cy={globeY + 56} rx="41" ry="18" fill="none" stroke={colors.rimHighlight} strokeWidth="1" opacity=".4"/>
      </g>
      {/* Glass globe dome filled with token balls (cleanly clipped inside glass rim) */}
      <g transform={`translate(${globeX.toFixed(2)} ${globeY.toFixed(2)})`}>
        <circle r="66" fill={`url(#${glassGradId})`} stroke={colors.outline} strokeWidth="2.2"/>
        {/* Packed token balls clipped strictly inside the glass dome */}
        <g clipPath={`url(#${globeClipId})`}>
          <motion.g style={{ y: ballsY }}>
            {globeBalls.map((ball, i) =>
              <circle key={i} cx={ball.x} cy={ball.y} r="14.5"
                fill={`url(#${ball.dark ? darkGradId : lightGradId})`}
                stroke={colors.outline} strokeWidth="1.45"/>
            )}
          </motion.g>
          {/* Crisp curved glass specular reflection arcs */}
          <path d="M-44-24A48 48 0 0 1-14-48" fill="none" stroke={colors.glassHighlight} strokeWidth="5.5" strokeLinecap="round" opacity=".6"/>
          <path d="M-48-10A48 48 0 0 1-47-16" fill="none" stroke={colors.glassHighlight} strokeWidth="4.5" strokeLinecap="round" opacity=".48"/>
          <path d="M36 32A48 48 0 0 1 18 46" fill="none" stroke={colors.glassHighlight} strokeWidth="2.6" strokeLinecap="round" opacity=".28"/>
        </g>
        {/* Outer glass rim stroke on top */}
        <circle r="66" fill="none" stroke={colors.outline} strokeWidth="2.2"/>
        {/* Top metallic lid cap + finial knob with cylindrical shading */}
        <g stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round">
          <path fill={`url(#${lidGradId})`} d="M-28-61v10a28 13 0 0 0 56 0v-10Z"/>
          <ellipse cx="0" cy="-61" rx="28" ry="13" fill={colors.lidTop}/>
          <ellipse cx="0" cy="-61" rx="23" ry="10.2" fill="none" stroke={colors.rimHighlight} strokeWidth=".9" opacity=".4"/>
          <path fill={`url(#${lidGradId})`} d="M-10-69v7a10 5 0 0 0 20 0v-7Z"/>
          <ellipse cx="0" cy="-69" rx="10" ry="5" fill={colors.lidTop}/>
        </g>
      </g>
    </motion.g>
  </svg>
}
