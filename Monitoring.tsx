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

// Isometric basis matching ServerTower.tsx, GPU.tsx & LoadBalancer.tsx:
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
  outline: '#5c636e',
  footTop: '#ffffff',
  footLeft: '#f3f5f7',
  footRight: '#dfe3e8',
  footInset: '#d4d9e0',
  standLeft: '#cfd4dc',
  standRight: '#b4bbc5',
  caseTop: '#f8f9fb',
  caseFront: '#f6f7f9',
  caseFrontLo: '#e9edf2',
  caseSide: '#dce0e6',
  caseSideLo: '#c8cfd9',
  standLeftHi: '#d8dde5',
  standLeftLo: '#bec5d0',
  standRightHi: '#bec5d0',
  standRightLo: '#a3acb8',
  screenBg: '#eef0f3',
  screenBgLo: '#e2e6ec',
  screenGloss: '#ffffff',
  screenBorder: '#7b838f',
  rimHighlight: '#ffffff',
  grid: '#d3d8e0',
  wave: '#3f4650',
  waveTail: '#7e8692',
  dotCore: '#3f4650',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  footTop: '#3e3e3e',
  footLeft: '#303030',
  footRight: '#242424',
  footInset: '#5a5a5a',
  standLeft: '#393939',
  standRight: '#262626',
  caseTop: '#414141',
  caseFront: '#373a40',
  caseFrontLo: '#2b2e33',
  caseSide: '#272a2f',
  caseSideLo: '#1c1e22',
  standLeftHi: '#42454c',
  standLeftLo: '#2e3137',
  standRightHi: '#2c2f35',
  standRightLo: '#1f2126',
  screenBg: '#1e2228',
  screenBgLo: '#14171c',
  screenGloss: '#cfd6e0',
  screenBorder: '#7c8490',
  rimHighlight: '#6b727d',
  grid: '#2f343c',
  wave: '#e2e6ec',
  waveTail: '#6c7480',
  dotCore: '#e2e6ec',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, inset, strokeWidth = 1.9 }: {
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

// Heartbeat / telemetry waveform vertices inside screen local space (x: -104..104, y: -56..56)
const wavePoints: Point[] = [
  [-108, 2],
  [-58, 2],
  [-46, -18],
  [-36, 4],
  [-24, 10],
  [-10, -36],
  [4, 40],
  [18, -8],
  [30, -4],
  [42, -22],
  [54, 2],
  [108, 2]
]

const wavePath = `M${wavePoints.map(([x, y]) => `${x} ${y}`).join('L')}`

function sampleWaveY(x: number) {
  for (let i = 0; i < wavePoints.length - 1; i++) {
    const [x0, y0] = wavePoints[i]
    const [x1, y1] = wavePoints[i + 1]
    if (x <= x1) {
      const k = Math.max(0, Math.min(1, (x - x0) / (x1 - x0)))
      return y0 + (y1 - y0) * k
    }
  }
  return wavePoints[wavePoints.length - 1][1]
}

const sweepMin = -104
const sweepMax = 104
const sweepGap = 44
const sweepSpan = sweepMax - sweepMin
const cycleDuration = 2900

function MonitorScreen({ sweep, colors }: { sweep: MotionValue<number>, colors: Palette }) {
  const uid = useId().replace(/:/g, '')
  const screenClipId = `monitor-screen-${uid}`
  const freshClipId = `monitor-fresh-${uid}`
  const tailClipId = `monitor-tail-${uid}`
  const screenGradId = `monitor-screen-bg-${uid}`
  const glossGradId = `monitor-screen-gloss-${uid}`
  const glowFilterId = `monitor-glow-${uid}`

  // Align right edge of fresh clip rect exactly with dotX (no 4px gap behind leading dot).
  const freshStart = sweepMin - 4
  const freshWidth = useTransform(sweep, x => Math.max(0, x - freshStart))
  const tailX = useTransform(sweep, x => x + sweepGap)
  const tailWidth = useTransform(sweep, x => Math.max(0, sweepMax - (x + sweepGap)))
  const dotX = sweep
  const dotY = useTransform(sweep, sampleWaveY)

  // Highlight spike pulse on the live corner LED when the sweep crosses the main ECG spike.
  const ledPulse = useTransform(sweep, x => {
    const dist = Math.abs(x - (-4))
    return dist < 24 ? 1 - dist / 24 : .25
  })
  const ledHaloOpacity = useTransform(ledPulse, v => v * .45)

  return <>
    <defs>
      <clipPath id={screenClipId}>
        <rect x="-102" y="-56" width="204" height="112" rx="6"/>
      </clipPath>
      <clipPath id={freshClipId}>
        <motion.rect x={freshStart} y="-60" width={freshWidth} height="120"/>
      </clipPath>
      <clipPath id={tailClipId}>
        <motion.rect x={tailX} y="-60" width={tailWidth} height="120"/>
      </clipPath>
      <linearGradient id={screenGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.screenBgLo}/>
        <stop offset="18%" stopColor={colors.screenBg}/>
        <stop offset="100%" stopColor={colors.screenBgLo}/>
      </linearGradient>
      <linearGradient id={glossGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.screenGloss} stopOpacity=".24"/>
        <stop offset="45%" stopColor={colors.screenGloss} stopOpacity=".05"/>
        <stop offset="100%" stopColor={colors.screenGloss} stopOpacity="0"/>
      </linearGradient>
      <filter id={glowFilterId} x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="2.8" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>

    {/* Recessed screen backdrop with subtle depth gradient */}
    <rect x="-102" y="-56" width="204" height="112" rx="6" fill={`url(#${screenGradId})`} stroke={colors.screenBorder} strokeWidth="1.6"/>

    {/* Horizontal + subtle vertical grid lines and sweeping telemetry waveform */}
    <g clipPath={`url(#${screenClipId})`}>
      {[-68, -34, 0, 34, 68].map(x =>
        <line key={x} x1={x} y1="-56" x2={x} y2="56" stroke={colors.grid} strokeWidth="1" opacity=".45"/>
      )}
      {[-34, 0, 34].map(y =>
        <line key={y} x1="-102" y1={y} x2="102" y2={y} stroke={colors.grid} strokeWidth="1.35" opacity=".85"/>
      )}
      {/* Subtle recessed top inner shadow inside screen */}
      <rect x="-102" y="-56" width="204" height="7" fill={colors.shadow} opacity=".07"/>
      {/* Previous fading trace ahead of the sweeping gap */}
      <g clipPath={`url(#${tailClipId})`}>
        <path d={wavePath} fill="none" stroke={colors.waveTail} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" opacity=".76"/>
      </g>
      {/* Crisp freshly drawn trace behind the leading dot */}
      <g clipPath={`url(#${freshClipId})`}>
        <path d={wavePath} fill="none" stroke={colors.activeLamp} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" opacity=".16"/>
        <path d={wavePath} fill="none" stroke={colors.wave} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
      {/* Sweeping leading dot with bright neon green live glow halo */}
      <motion.circle cx={dotX} cy={dotY} r="10.5" fill={colors.activeLamp} opacity=".28" filter={`url(#${glowFilterId})`}/>
      <motion.circle cx={dotX} cy={dotY} r="5.2" fill={colors.dotCore} stroke={colors.screenBg} strokeWidth="1.8"/>
      <motion.circle cx={dotX} cy={dotY} r="2.2" fill={colors.activeLamp}/>
      {/* Subtle diagonal glass specular reflection */}
      <path d="M-104-58H24L-54 58H-104Z" fill={`url(#${glossGradId})`}/>
    </g>
    {/* Crisp bottom-right screen inner rim catchlight */}
    <rect x="-101" y="-55" width="202" height="110" rx="5.5" fill="none" stroke={colors.rimHighlight} strokeWidth=".9" opacity=".25"/>

    {/* Subtle bright green status LED in the lower-right bezel frame with glow halo */}
    <circle cx="88" cy="63.5" r="2.2" fill={colors.lamp} opacity=".45"/>
    <motion.circle cx="88" cy="63.5" r="5.4" fill={colors.activeLamp} filter={`url(#${glowFilterId})`}
      style={{ opacity: ledHaloOpacity }}/>
    <motion.circle cx="88" cy="63.5" r="2.4" fill={colors.activeLamp} style={{ opacity: ledPulse }}/>
  </>
}

function Clock({ sweep, hovering }: { sweep: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.9 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    const step = (delta * speed.current / cycleDuration) * sweepSpan
    const next = sweep.get() + step
    sweep.set(next > sweepMax ? sweepMin + (next - sweepMax) : next)
  })
  return null
}

export type MonitoringProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function Monitoring({ theme = 'system', paused = false, style, ...props }: MonitoringProps) {
  const uid = useId().replace(/:/g, '')
  const caseFrontGradId = `mon-case-front-${uid}`
  const caseSideGradId = `mon-case-side-${uid}`
  const standLeftGradId = `mon-stand-left-${uid}`
  const standRightGradId = `mon-stand-right-${uid}`

  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused
  // Initial position matches the mid-sweep gap in the reference frame.
  const sweep = useMotionValue(-14)
  const hovering = useMotionValue(0)

  const bFront = -14
  const cMid = 156
  const [cx, cy] = proj(0, bFront, cMid)

  // Exact back-bezel offset in the front-face isometric plane for Δb = +24
  const depthB = 24
  const ox = depthB
  const oy = -depthB * 2 * slope // -24.96
  const hw = 116
  const hh = 71
  const r = 13

  // Exact circular-arc tangents matching <rect rx={r}> along extrusion vector (ox, oy)
  const vLen = Math.hypot(ox, oy)
  const nx = -oy / vLen // +0.7208
  const ny = ox / vLen  // +0.6931
  const tlX = -hw + r - nx * r
  const tlY = -hh + r - ny * r
  const brX = hw - r + nx * r
  const brY = hh - r + ny * r
  const trX = hw - r + nx * r
  const trY = -hh + r - ny * r

  // Seamless outer shell using true SVG circular arcs (`A`) matching front <rect rx={r}>
  const topLeftJoin =
    `M${tlX.toFixed(2)} ${tlY.toFixed(2)}` +
    `L${(tlX + ox).toFixed(2)} ${(tlY + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(-hw + r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `L${(hw - r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(hw + ox).toFixed(2)} ${(-hh + r + oy).toFixed(2)}` +
    `L${(hw + ox).toFixed(2)} ${(hh - r + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(brX + ox).toFixed(2)} ${(brY + oy).toFixed(2)}` +
    `L${brX.toFixed(2)} ${brY.toFixed(2)}` +
    `L${(-hw + r).toFixed(2)} ${hh}Z`
  const topFaceHighlight =
    `M${tlX.toFixed(2)} ${tlY.toFixed(2)}` +
    `L${(tlX + ox).toFixed(2)} ${(tlY + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(-hw + r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `L${(hw - r + ox).toFixed(2)} ${(-hh + oy).toFixed(2)}` +
    `A${r} ${r} 0 0 1 ${(trX + ox).toFixed(2)} ${(trY + oy).toFixed(2)}` +
    `L${trX.toFixed(2)} ${trY.toFixed(2)}` +
    `A${r} ${r} 0 0 0 ${hw - r} ${-hh}` +
    `L${-hw + r} ${-hh}` +
    `A${r} ${r} 0 0 0 ${tlX.toFixed(2)} ${tlY.toFixed(2)}Z`
  const cornerBevelRight = `M${trX.toFixed(2)} ${trY.toFixed(2)}L${(trX + ox).toFixed(2)} ${(trY + oy).toFixed(2)}`

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric monitoring display with live sweeping heartbeat graph"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={caseFrontGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.caseFront}/>
        <stop offset="100%" stopColor={colors.caseFrontLo}/>
      </linearGradient>
      <linearGradient id={caseSideGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.caseSide}/>
        <stop offset="100%" stopColor={colors.caseSideLo}/>
      </linearGradient>
      <linearGradient id={standLeftGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.standLeftLo}/>
        <stop offset="45%" stopColor={colors.standLeftHi}/>
        <stop offset="100%" stopColor={colors.standLeftLo}/>
      </linearGradient>
      <linearGradient id={standRightGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.standRightLo}/>
        <stop offset="45%" stopColor={colors.standRightHi}/>
        <stop offset="100%" stopColor={colors.standRightLo}/>
      </linearGradient>
    </defs>
    {running && <Clock sweep={sweep} hovering={hovering}/>}
    <motion.g className="monitoring-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded base platform */}
      <BasePlate width={288} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Layered soft ambient + crisp contact shadow under the monitor stand foot */}
      <path fill={colors.shadow} opacity=".05"
        d={boxFace(-68, -51, 0, 72, -51, 0, 74, 51, 0, -68, 51, 0)}/>
      <path fill={colors.shadow} opacity=".09"
        d={boxFace(-61, -45, 0, 63, -45, 0, 65, 45, 0, -61, 45, 0)}/>
      {/* Stand base foot */}
      <RoundedBox aC={0} bC={0} ha={58} hb={42} c0={0} c1={19} r={12}
        top={colors.footTop} left={colors.footLeft} right={colors.footRight}
        outline={colors.outline} inset={colors.footInset} strokeWidth={2}/>
      {/* Subtle contact shadow where stand column meets foot */}
      <path fill={colors.shadow} opacity=".08"
        d={boxFace(-21, -13, 19, 22, -13, 19, 22, 15, 19, -21, 15, 19)}/>
      {/* Vertical stand column with directional brushed shading */}
      <g stroke={colors.outline} strokeWidth="2" strokeLinejoin="round">
        <path fill={`url(#${standLeftGradId})`} d={boxFace(-18, -10, 19, 18, -10, 19, 18, -10, 96, -18, -10, 96)}/>
        <path fill={`url(#${standRightGradId})`} d={boxFace(18, -10, 19, 18, 12, 19, 18, 12, 96, 18, -10, 96)}/>
      </g>
      {/* Monitor display projected into the (a, c) vertical isometric face */}
      <g transform={`translate(${cx} ${cy}) matrix(1 ${slope} 0 1 0 0)`}>
        {/* Extruded side & top casing shell */}
        <path fill={`url(#${caseSideGradId})`} stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round" d={topLeftJoin}/>
        {/* Top bezel thickness face highlight */}
        <path fill={colors.caseTop} stroke="none" d={topFaceHighlight}/>
        <path stroke={colors.outline} strokeWidth="1.25" strokeLinecap="round" opacity=".45" d={cornerBevelRight}/>
        {/* Front rounded monitor bezel with subtle directional gradient */}
        <rect x={-hw} y={-hh} width={hw * 2} height={hh * 2} rx={r}
          fill={`url(#${caseFrontGradId})`} stroke={colors.outline} strokeWidth="2.1"/>
        {/* Crisp inner bezel rim highlight */}
        <rect x={-hw + 2.5} y={-hh + 2.5} width={hw * 2 - 5} height={hh * 2 - 5} rx={r - 2}
          fill="none" stroke={colors.rimHighlight} strokeWidth="1.1" opacity=".45"/>
        {/* Recessed screen with live sweeping ECG graph */}
        <MonitorScreen sweep={sweep} colors={colors}/>
      </g>
    </motion.g>
  </svg>
}
