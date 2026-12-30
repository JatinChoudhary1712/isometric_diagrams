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
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#343B44',
  leftPageStops: ['#ffffff', '#f3f6fa'],
  rightPageStops: ['#eff3f8', '#dce2eb'],
  topRimStops: ['#e4e9f0', '#cfd6e0'],
  innerFrame: '#cfd6e0',
  bevelLight: '#ffffff',
  spineCrease: '#8e98a6',
  glyphA: '#343B44',
  glyphWen: '#343B44',
  lineIdle: '#c5cdd8',
  lineActive: '#343B44',
  lineGhost: '#dce2eb',
  lamp: '#00e65c',
  activeLamp: '#39ff14',
  lampCore: '#e8fff0'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#c4cbd6'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#c4cbd6',
  leftPageStops: ['#4d5460', '#3d434e'],
  rightPageStops: ['#3e4450', '#2c313a'],
  topRimStops: ['#5c6472', '#434a56'],
  innerFrame: '#667080',
  bevelLight: '#7b8596',
  spineCrease: '#20242b',
  glyphA: '#eef2f7',
  glyphWen: '#eef2f7',
  lineIdle: '#606978',
  lineActive: '#e6ebf2',
  lineGhost: '#343a44',
  lamp: '#00ff66',
  activeLamp: '#78ffab',
  lampCore: '#eafff2'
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

  return <g stroke={outline} strokeWidth="2.2" strokeLinejoin="round">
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

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)
const easeOut = (t: number) => 1 - (1 - t) ** 3

function bell(p: number, start: number, peak: number, end: number) {
  if (p <= start || p >= end) return 0
  if (p < peak) return easeInOut((p - start) / (peak - start))
  return 1 - easeInOut((p - peak) / (end - peak))
}

const SOURCE_LINES = [
  { y: 4, w: 56, start: .06 },
  { y: 17, w: 46, start: .20 },
  { y: 30, w: 52, start: .34 },
  { y: 43, w: 38, start: .48 }
] as const

const TARGET_LINES = [
  { y: 4, w: 52, start: .11 },
  { y: 17, w: 56, start: .25 },
  { y: 30, w: 42, start: .39 },
  { y: 43, w: 48, start: .53 }
] as const

function SourceLine({ y, w, start, progress, colors, glowFilterId, isDark }: {
  y: number, w: number, start: number, progress: MotionValue<number>,
  colors: Palette, glowFilterId: string, isDark: boolean
}) {
  // Illuminates into dark charcoal when scanned and stays active until cycle reset
  const active = useTransform(progress, p => {
    if (p < start) return 0
    if (p < start + .08) return easeOut((p - start) / .08)
    if (p < .88) return 1
    if (p < .96) return 1 - easeInOut((p - .88) / .08)
    return 0
  })
  // Crisp neon green scan pulse as this line is read for translation
  const pulse = useTransform(progress, p => bell(p, start - .02, start + .06, start + .18))

  return <g>
    <rect x="-28" y={y} width={w} height="5.4" rx="2.7" fill={colors.lineIdle}/>
    <motion.rect x="-28" y={y} width={w} height="5.4" rx="2.7" fill={colors.lineActive} style={{ opacity: active }}/>
    <motion.g style={{ opacity: pulse }}>
      <rect x="-29" y={y - 1} width={w + 2} height="7.4" rx="3.7" fill={colors.lamp}
        opacity={isDark ? '.78' : '.60'} filter={`url(#${glowFilterId})`}/>
      <rect x="-28" y={y} width={w} height="5.4" rx="2.7" fill={colors.lamp}/>
      <rect x="-26" y={y + 1.4} width={w - 4} height="2.4" rx="1.2" fill={colors.activeLamp}/>
      <rect x="-24" y={y + 2} width={w - 10} height="1.2" rx=".6" fill={colors.lampCore} opacity=".9"/>
    </motion.g>
  </g>
}

function TargetLine({ y, w, start, progress, colors, glowFilterId, isDark }: {
  y: number, w: number, start: number, progress: MotionValue<number>,
  colors: Palette, glowFilterId: string, isDark: boolean
}) {
  // Sweeps/materializes left-to-right in sync with its source line
  const sweepWidth = useTransform(progress, p => {
    if (p < start) return 0
    if (p < start + .13) return w * easeOut((p - start) / .13)
    if (p < .96) return w
    return 0
  })
  const fade = useTransform(progress, p => {
    if (p < start) return 0
    if (p < .88) return 1
    if (p < .96) return 1 - easeInOut((p - .88) / .08)
    return 0
  })
  const pulse = useTransform(progress, p => bell(p, start, start + .08, start + .20))

  return <g>
    {/* Subtle ghost slot showing where translated text will materialize */}
    <rect x="-28" y={y} width={w} height="5.4" rx="2.7" fill={colors.lineGhost}/>
    <motion.g style={{ opacity: fade }}>
      <motion.rect x="-28" y={y} height="5.4" rx="2.7" fill={colors.lineActive} style={{ width: sweepWidth }}/>
      <motion.g style={{ opacity: pulse }}>
        <motion.rect x="-28" y={y - 1} height="7.4" rx="3.7" fill={colors.lamp}
          opacity={isDark ? '.80' : '.62'} filter={`url(#${glowFilterId})`} style={{ width: sweepWidth }}/>
        <motion.rect x="-28" y={y} height="5.4" rx="2.7" fill={colors.lamp} style={{ width: sweepWidth }}/>
        <motion.rect x="-27" y={y + 1.5} height="2.4" rx="1.2" fill={colors.activeLamp} style={{ width: sweepWidth }}/>
      </motion.g>
    </motion.g>
  </g>
}

const cycleDuration = 4800

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type TranslationProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function Translation({ theme = 'system', paused = false, style, ...props }: TranslationProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const isDark = colors === dark
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing mid-translation with active lines glowing and 文 translating cleanly
  const progress = useMotionValue(.58)
  const hovering = useMotionValue(0)

  // Neon green accent pulse on 文 once all 4 lines are translated (0.64..0.88)
  const wenGlow = useTransform(progress, p => bell(p, .62, .74, .88))
  // Active translation flow pulse across the top spine while lines are translating
  const flowGlow = useTransform(progress, p => bell(p, .06, .38, .72))

  const leftPageGradId = `tr-left-${uid}`
  const rightPageGradId = `tr-right-${uid}`
  const topRimGradId = `tr-top-${uid}`
  const glowFilterId = `tr-glow-${uid}`
  const shadowBlurId = `tr-shadow-${uid}`

  // V-folded standing bilingual book geometry:
  // Spine centered at x=0 (aS = +48, bS = -48), left wing along -a to a=-44, right wing along +b to b=+44
  // Height c = 0..128, extruded thickness t = 12 inward behind both wings
  const aS = 48
  const bS = -48
  const L = 92
  const H = 128
  const T = 12
  const aL = aS - L // -44
  const bR = bS + L // +44
  const aIn = aS - T // +36
  const bIn = bS + T // -36

  // Rounded outer corners (radius r = 10 along c & wing axis) for front faces and top rim
  const R = 10
  const leftFacePath =
    `M${pt(aS, bS, 0)}L${pt(aL + R, bS, 0)}Q${pt(aL, bS, 0)} ${pt(aL, bS, R)}` +
    `L${pt(aL, bS, H - R)}Q${pt(aL, bS, H)} ${pt(aL + R, bS, H)}` +
    `L${pt(aS, bS, H)}Z`

  const rightFacePath =
    `M${pt(aS, bS, 0)}L${pt(aS, bR - R, 0)}Q${pt(aS, bR, 0)} ${pt(aS, bR, R)}` +
    `L${pt(aS, bR, H - R)}Q${pt(aS, bR, H)} ${pt(aS, bR - R, H)}` +
    `L${pt(aS, bS, H)}Z`

  // Extruded V-shaped top rim thickness at c = H
  const topRimPath =
    `M${pt(aS, bS, H)}L${pt(aL + R, bS, H)}Q${pt(aL, bS, H)} ${pt(aL, bS + 4, H)}` +
    `L${pt(aL, bIn, H)}L${pt(aIn, bIn, H)}L${pt(aIn, bR, H)}` +
    `L${pt(aS - 4, bR, H)}Q${pt(aS, bR, H)} ${pt(aS, bR - R, H)}Z`

  // Subtle page-sheet center crease line inside the top rim
  const topSheetLine =
    `M${pt(aL + 4, bS + T / 2, H)}L${pt(aS - T / 2, bS + T / 2, H)}L${pt(aS - T / 2, bR - 4, H)}`

  // Centers of the left and right page planes for local (u, v) glyph & line layout
  const [lx, ly] = proj((aL + aS) / 2, bS, H / 2)
  const [rx, ry] = proj(aS, (bS + bR) / 2, H / 2)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric V-folded bilingual translation book translating text from A to 文"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={leftPageGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.leftPageStops[0]}/>
        <stop offset="100%" stopColor={colors.leftPageStops[1]}/>
      </linearGradient>
      <linearGradient id={rightPageGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.rightPageStops[0]}/>
        <stop offset="100%" stopColor={colors.rightPageStops[1]}/>
      </linearGradient>
      <linearGradient id={topRimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.topRimStops[0]}/>
        <stop offset="100%" stopColor={colors.topRimStops[1]}/>
      </linearGradient>
      <filter id={glowFilterId} x="-50%" y="-80%" width="200%" height="260%">
        <feGaussianBlur stdDeviation="3.2"/>
      </filter>
      <filter id={shadowBlurId} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="4"/>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="translation-art" transform="translate(330 392)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Blurred V-shaped contact shadows beneath both standing book wings */}
      <g filter={`url(#${shadowBlurId})`} opacity={isDark ? '.34' : '.12'}>
        <path fill={colors.shadow} d={boxFace(aL - 4, bS - 4, 0, aS + 4, bS - 4, 0, aS + 4, bIn + 14, 0, aL - 4, bIn + 14, 0)}/>
        <path fill={colors.shadow} d={boxFace(aIn - 14, bS - 4, 0, aS + 4, bS - 4, 0, aS + 4, bR + 4, 0, aIn - 14, bR + 4, 0)}/>
      </g>

      {/* Subtle inner back-wall shading visible inside the top V-notch */}
      <path d={boxFace(aIn, bIn, 0, aIn, bR, 0, aIn, bR, H, aIn, bIn, H)}
        fill={colors.topRimStops[1]} stroke={colors.outline} strokeWidth="1.5" strokeLinejoin="round"/>

      {/* Extruded V-shaped top rim thickness */}
      <path d={topRimPath} fill={`url(#${topRimGradId})`} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"/>
      <path d={topSheetLine} fill="none" stroke={colors.innerFrame} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>

      {/* Left page (source: A) */}
      <path d={leftFacePath} fill={`url(#${leftPageGradId})`} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"/>
      {/* Crisp top-edge specular bevel highlight on left page */}
      <path d={`M${pt(aL + R, bS, H - 2)}L${pt(aS - 3, bS, H - 2)}`} fill="none"
        stroke={colors.bevelLight} strokeWidth="1.4" strokeLinecap="round" opacity={isDark ? '.42' : '.92'}/>

      {/* Right page (target: 文) */}
      <path d={rightFacePath} fill={`url(#${rightPageGradId})`} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"/>
      {/* Crisp top-edge specular bevel highlight on right page */}
      <path d={`M${pt(aS, bS + 3, H - 2)}L${pt(aS, bR - R, H - 2)}`} fill="none"
        stroke={colors.bevelLight} strokeWidth="1.35" strokeLinecap="round" opacity={isDark ? '.32' : '.82'}/>

      {/* Center vertical spine crease & neon active translation indicator dot */}
      <line x1={proj(aS, bS, 2)[0]} y1={proj(aS, bS, 2)[1]} x2={proj(aS, bS, H - 2)[0]} y2={proj(aS, bS, H - 2)[1]}
        stroke={colors.outline} strokeWidth="2.2" strokeLinecap="round"/>
      <motion.g style={{ opacity: flowGlow }}>
        <line x1={proj(aS, bS, 26)[0]} y1={proj(aS, bS, 26)[1]} x2={proj(aS, bS, 102)[0]} y2={proj(aS, bS, 102)[1]}
          stroke={colors.lamp} strokeWidth="4.8" strokeLinecap="round"
          opacity={isDark ? '.68' : '.48'} filter={`url(#${glowFilterId})`}/>
        <line x1={proj(aS, bS, 26)[0]} y1={proj(aS, bS, 26)[1]} x2={proj(aS, bS, 102)[0]} y2={proj(aS, bS, 102)[1]}
          stroke={colors.activeLamp} strokeWidth="1.8" strokeLinecap="round"/>
      </motion.g>

      {/* Left page content: inner bezel, upright isometric "A", and 4 sequential source lines */}
      <g transform={`translate(${lx.toFixed(2)} ${ly.toFixed(2)}) matrix(1 ${slope} 0 1 0 0)`}>
        <rect x="-37" y="-54" width="74" height="108" rx="6" fill="none" stroke={colors.innerFrame} strokeWidth="1.3"/>
        {/* Bold upright isometric "A" glyph */}
        <g fill="none" stroke={colors.glyphA} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-15 -10L-2 -44L2 -44L15 -10" strokeWidth="5.4"/>
          <path d="M-9.5 -21H9.5" strokeWidth="4.6"/>
        </g>
        {/* 4 sequential source text lines */}
        {SOURCE_LINES.map((line, i) => (
          <SourceLine key={i} y={line.y} w={line.w} start={line.start}
            progress={progress} colors={colors} glowFilterId={glowFilterId} isDark={isDark}/>
        ))}
      </g>

      {/* Right page content: inner bezel, upright isometric "文", and 4 sweeping translated lines */}
      <g transform={`translate(${rx.toFixed(2)} ${ry.toFixed(2)}) matrix(1 ${-slope} 0 1 0 0)`}>
        <rect x="-37" y="-54" width="74" height="108" rx="6" fill="none" stroke={colors.innerFrame} strokeWidth="1.3"/>
        {/* Bold upright isometric "文" glyph + neon green completion accent pulse */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <g stroke={colors.glyphWen}>
            <path d="M0 -46V-38" strokeWidth="4.8"/>
            <path d="M-16 -37H16" strokeWidth="4.8"/>
            <path d="M8 -37Q4 -22 -14 -10" strokeWidth="4.8"/>
            <path d="M-8 -37Q-2 -22 14 -10" strokeWidth="4.8"/>
          </g>
          <motion.g style={{ opacity: wenGlow }}>
            <g stroke={colors.lamp} opacity={isDark ? '.82' : '.65'} filter={`url(#${glowFilterId})`}>
              <path d="M0 -46V-38" strokeWidth="7.5"/>
              <path d="M-16 -37H16" strokeWidth="7.5"/>
              <path d="M8 -37Q4 -22 -14 -10" strokeWidth="7.5"/>
              <path d="M-8 -37Q-2 -22 14 -10" strokeWidth="7.5"/>
            </g>
            <g stroke={colors.activeLamp}>
              <path d="M0 -46V-38" strokeWidth="4.8"/>
              <path d="M-16 -37H16" strokeWidth="4.8"/>
              <path d="M8 -37Q4 -22 -14 -10" strokeWidth="4.8"/>
              <path d="M-8 -37Q-2 -22 14 -10" strokeWidth="4.8"/>
            </g>
            <g stroke={colors.lampCore} opacity=".88">
              <path d="M0 -46V-38" strokeWidth="1.6"/>
              <path d="M-16 -37H16" strokeWidth="1.6"/>
              <path d="M8 -37Q4 -22 -14 -10" strokeWidth="1.6"/>
              <path d="M-8 -37Q-2 -22 14 -10" strokeWidth="1.6"/>
            </g>
          </motion.g>
        </g>
        {/* 4 synchronized translated text lines */}
        {TARGET_LINES.map((line, i) => (
          <TargetLine key={i} y={line.y} w={line.w} start={line.start}
            progress={progress} colors={colors} glowFilterId={glowFilterId} isDark={isDark}/>
        ))}
      </g>
    </motion.g>
  </svg>
}
