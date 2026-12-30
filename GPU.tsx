import { useId, useRef, useSyncExternalStore, type SVGProps } from 'react'
import { motion, useAnimationFrame, useMotionValue, useTransform, type MotionValue } from 'framer-motion'
import { useReducedMotionPreference } from './ServerTower'
import './server-tower.css'

const slope = .52
const bladeCount = 9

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

// Isometric basis matching ServerTower.tsx:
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
  baseTopStops: ['#ffffff', '#f4f6f9'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  screw: '#e0e4e9',
  chassisTop: '#f6f7f9',
  chassisTopStops: ['#fbfcfd', '#eef1f5'],
  chassisFront: '#f4f6f8',
  chassisFrontStops: ['#f8f9fb', '#e8ecf1'],
  chassisSide: '#dfe3e8',
  chassisSideStops: ['#e4e8ee', '#d2d7df'],
  chassisInner: '#6a727f',
  chassisInnerLight: '#88909d',
  chassisFloor: '#555d69',
  bevelLight: '#ffffff',
  outline: '#5c636e',
  handle: '#f8f9fa',
  handleSide: '#dce0e6',
  gpuShroud: '#f8f9fa',
  gpuShroudStops: ['#ffffff', '#eef1f5', '#dfe4eb'],
  gpuShroudShade: '#dfe3e8',
  gpuTop: '#f2f4f7',
  gpuTopStops: ['#fafbfc', '#e7ebf0'],
  gpuSide: '#d7dce2',
  gpuSideStops: ['#dfe4ea', '#cbd1da'],
  gpuBracket: '#e5e8ed',
  gpuCavity: '#7b8491',
  gpuCavityStops: ['#6d7684', '#848d9b'],
  gpuHeatsink: '#626a76',
  gpuFin: '#aeb6c1',
  gpuWell: '#646c78',
  gpuBlade: '#9ca4b0',
  gpuBladeStroke: '#59616d',
  gpuHub: '#4e5560',
  gpuHubHighlight: '#8c95a3',
  gpuAccent: '#9ca4b0',
  connector: '#68707d',
  connectorTop: '#848d9a',
  connectorPin: '#b5bdc8',
  cable: '#767e8b',
  cableHighlight: '#adb5c0',
  vent: '#777f8b',
  chip: '#5e6672',
  lamp: '#00e65c',
  activeLamp: '#39ff14',
  lampCore: '#e6ffef'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  baseTopStops: ['#35383e', '#2a2d32'],
  pinstripe: '#606060',
  shadow: '#000',
  screw: '#404040',
  chassisTop: '#3c3c3c',
  chassisTopStops: ['#454952', '#353840'],
  chassisFront: '#2f2f2f',
  chassisFrontStops: ['#363a42', '#282b31'],
  chassisSide: '#232323',
  chassisSideStops: ['#2a2d33', '#1d1f24'],
  chassisInner: '#181818',
  chassisInnerLight: '#2b2b2b',
  chassisFloor: '#0e0e0e',
  bevelLight: '#737c8b',
  outline: '#a8a8a8',
  handle: '#3e3e3e',
  handleSide: '#262626',
  gpuShroud: '#3e3e3e',
  gpuShroudStops: ['#4a4f58', '#3c4048', '#2f3239'],
  gpuShroudShade: '#2d2d2d',
  gpuTop: '#4c4c4c',
  gpuTopStops: ['#555a64', '#42464f'],
  gpuSide: '#262626',
  gpuSideStops: ['#2f333a', '#1f2227'],
  gpuBracket: '#464646',
  gpuCavity: '#171717',
  gpuCavityStops: ['#14161a', '#242830'],
  gpuHeatsink: '#141414',
  gpuFin: '#7a7a7a',
  gpuWell: '#141414',
  gpuBlade: '#585858',
  gpuBladeStroke: '#9c9c9c',
  gpuHub: '#e5e5e5',
  gpuHubHighlight: '#ffffff',
  gpuAccent: '#868686',
  connector: '#171717',
  connectorTop: '#383838',
  connectorPin: '#666',
  cable: '#525252',
  cableHighlight: '#909090',
  vent: '#a6a6a6',
  chip: '#d8d8d8',
  lamp: '#00ff66',
  activeLamp: '#66ff99',
  lampCore: '#eafff2'
}

type Palette = typeof light

type GpuDefs = {
  baseTop: string
  chassisTop: string
  chassisFront: string
  chassisSide: string
  gpuShroud: string
  gpuTop: string
  gpuSide: string
  gpuCavity: string
  glow: string
  isDark: boolean
}

function BasePlate({ width, height, corner, palette, pinstripe, topFill, rimHighlight, isDark }: {
  width: number, height: number, corner: number, palette: string[], pinstripe: string,
  topFill: string, rimHighlight: string, isDark: boolean
}) {
  const [, left, right, outline] = palette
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

  const topLoop = `M${edge} 0${frontRight(0)}${frontLeft(0)}
    Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
    L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
    L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`

  return <g stroke={outline} strokeWidth="2.3" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={topFill} d={topLoop}/>
    <path transform="scale(.982)" fill="none" stroke={rimHighlight} strokeWidth="1.2" opacity={isDark ? .4 : .85} d={topLoop}/>
    <path transform="scale(.945)" fill="none" stroke={pinstripe} strokeWidth="1.5" d={topLoop}/>
  </g>
}

function FanRotor({ angle, colors, cx, cy, r = 22.5 }: {
  angle: MotionValue<number>, colors: Palette, cx: number, cy: number, r?: number
}) {
  const spin = useTransform(angle, degrees => `rotate(${degrees}deg)`)
  return <g transform={`translate(${cx} ${cy})`}>
    <circle r={r} fill={colors.gpuWell} stroke={colors.outline} strokeWidth="1.7"/>
    <circle r={r - 2.6} fill="none" stroke={colors.gpuBladeStroke} strokeWidth=".85" opacity=".45"/>
    <motion.g style={{ transform: spin, originX: .5, originY: .5 }}>
      <circle r={r - 2} opacity="0"/>
      {Array.from({ length: bladeCount }, (_, index) =>
        <path key={index} transform={`rotate(${index * 360 / bladeCount})`}
          fill={colors.gpuBlade} stroke={colors.gpuBladeStroke} strokeWidth=".9"
          d="M4.5-1.8C9-4 12.5-12.5 17.5-12.5C20.2-12.5 21-7.5 18.8-3.8C16 1 9.5 3.6 4.5 2.8Z"/>
      )}
    </motion.g>
    <circle r="5.5" fill={colors.gpuHub} stroke={colors.outline} strokeWidth="1.3"/>
    <circle r="2.4" fill="none" stroke={colors.gpuHubHighlight} strokeWidth=".9" opacity=".6"/>
  </g>
}

function Connector({ a0, a1, b0, b1, cBase, colors }: {
  a0: number, a1: number, b0: number, b1: number, cBase: number, colors: Palette
}) {
  const h = 5.5
  const aMid = (a0 + a1) / 2
  const bMid = (b0 + b1) / 2
  return <g stroke={colors.outline} strokeWidth="1.15" strokeLinejoin="round">
    <path fill={colors.connector} d={boxFace(a0, b0, cBase, a1, b0, cBase, a1, b0, cBase + h, a0, b0, cBase + h)}/>
    <path fill={colors.connector} d={boxFace(a1, b0, cBase, a1, b1, cBase, a1, b1, cBase + h, a1, b0, cBase + h)}/>
    <path fill={colors.connectorTop} d={boxFace(a0, b0, cBase + h, a1, b0, cBase + h, a1, b1, cBase + h, a0, b1, cBase + h)}/>
    {/* Subtle 8-pin top slot notches */}
    <path stroke={colors.connectorPin} strokeWidth=".85" strokeLinecap="round"
      d={`M${pt(a0 + 2.8, bMid, cBase + h)}L${pt(aMid - 1.2, bMid, cBase + h)}M${pt(aMid + 1.2, bMid, cBase + h)}L${pt(a1 - 2.8, bMid, cBase + h)}`}/>
  </g>
}

function useIndicatorOpacity(hoverTime: MotionValue<number>, index: number) {
  return useTransform(() => {
    const hoverElapsed = hoverTime.get()
    if (hoverElapsed < 0) return 0
    const sweepElapsed = hoverElapsed % sweepDuration
    return sweepElapsed >= index * indicatorInterval ? 1 : 0
  })
}

function GpuCard({ bFront, index, angle, hoverTime, colors, defs }: {
  bFront: number, index: number, angle: MotionValue<number>, hoverTime: MotionValue<number>, colors: Palette, defs: GpuDefs
}) {
  const aL = -84
  const aR = 84
  const cBot = 18
  const cTop = 114
  const cFaceBot = 36
  const cMid = (cFaceBot + cTop) / 2 // 75
  const hHalf = (cTop - cFaceBot) / 2 // 39 (total face height = 78)
  const bBack = bFront + 18
  const bHeatsink = bFront + 4
  const [cx, cy] = proj(0, bFront, cMid)
  const opacity = useIndicatorOpacity(hoverTime, index)
  const finCount = 12

  return <g>
    {/* Subtle PCIe mounting bracket ear peeking on the far-left edge */}
    <path fill={colors.gpuBracket} stroke={colors.outline} strokeWidth="1.5" strokeLinejoin="round"
      d={boxFace(aL - 5, bFront + 4, cTop - 2, aL, bFront + 4, cTop - 2, aL, bBack - 2, cTop - 2, aL - 5, bBack - 2, cTop - 2)}/>
    <path fill={defs.gpuSide} stroke={colors.outline} strokeWidth="1.5" strokeLinejoin="round"
      d={boxFace(aL - 5, bFront + 4, cFaceBot + 14, aL, bFront + 4, cFaceBot + 14, aL, bFront + 4, cTop - 2, aL - 5, bFront + 4, cTop - 2)}/>
    {/* Right-side card thickness / shroud bevel */}
    <path fill={defs.gpuSide} stroke={colors.outline} strokeWidth="1.65" strokeLinejoin="round"
      d={boxFace(aR, bFront, cBot, aR, bBack, cBot, aR, bBack, cTop, aR, bFront, cTop)}/>
    {/* Stepped top face: dark recessed heatsink center flanked by raised metallic shroud caps */}
    <path fill={defs.gpuTop} stroke={colors.outline} strokeWidth="1.55" strokeLinejoin="round"
      d={boxFace(aL, bFront, cTop, -24, bFront, cTop, -24, bBack, cTop, aL, bBack, cTop)}/>
    <path fill={defs.gpuTop} stroke={colors.outline} strokeWidth="1.55" strokeLinejoin="round"
      d={boxFace(24, bFront, cTop, aR, bFront, cTop, aR, bBack, cTop, 24, bBack, cTop)}/>
    {/* Front thin lip bridging across the heatsink recess */}
    <path fill={defs.gpuTop} stroke={colors.outline} strokeWidth="1.4" strokeLinejoin="round"
      d={boxFace(-24, bFront, cTop, 24, bFront, cTop, 24, bHeatsink, cTop, -24, bHeatsink, cTop)}/>
    {/* Exposed dark heatsink fin channel */}
    <path fill={colors.gpuHeatsink} stroke={colors.outline} strokeWidth="1.35" strokeLinejoin="round"
      d={boxFace(-24, bHeatsink, cTop, 24, bHeatsink, cTop, 24, bBack, cTop, -24, bBack, cTop)}/>
    {Array.from({ length: finCount }, (_, i) => {
      const a = -21 + i * 3.8
      return <path key={i} stroke={colors.gpuFin} strokeWidth="1.05"
        d={`M${pt(a, bHeatsink + .8, cTop)}L${pt(a, bBack - .8, cTop)}`}/>
    })}
    {/* Crisp top-edge bevel highlight along front shroud & heatsink rim */}
    <path stroke={colors.bevelLight} strokeWidth="1.15" strokeLinecap="round" opacity={defs.isDark ? .42 : .88}
      d={`M${pt(aL + 2, bFront + .8, cTop)}L${pt(aR - 2, bFront + .8, cTop)}`}/>
    {/* Low-profile dual 8-pin PCIe power connectors aligned neatly on the right shroud cap */}
    <Connector a0={34} a1={49} b0={bFront + 4} b1={bBack - 2} cBase={cTop} colors={colors}/>
    <Connector a0={53} a1={68} b0={bFront + 4} b1={bBack - 2} cBase={cTop} colors={colors}/>
    {/* Front shroud face projected into the (a, c) isometric plane */}
    <g transform={`translate(${cx} ${cy}) matrix(1 ${slope} 0 1 0 0)`}>
      {/* Main shroud body with subtle metallic sheen */}
      <rect x={aL} y={-hHalf} width={aR - aL} height={hHalf * 2} rx="3.5"
        fill={defs.gpuShroud} stroke={colors.outline} strokeWidth="1.95"/>
      {/* Inner top-edge machined bevel highlight */}
      <path d={`M${aL + 4} ${-hHalf + 1.8}H${aR - 4}`} stroke={colors.bevelLight} strokeWidth="1.15"
        strokeLinecap="round" opacity={defs.isDark ? .38 : .85}/>
      {/* Sculpted dark X-cavity framing both dual fans (RTX-style bowtie cutout) */}
      <path fill={defs.gpuCavity} stroke={colors.outline} strokeWidth="1.4" strokeLinejoin="round"
        d="M-74-20L-62-30H-24L-6-12H6L24-30H62L74-20V17L62 27H24L6 9H-6L-24 27H-62L-74 17Z"/>
      {/* Crisp white diagonal X-frame bridge dividing the dual fans */}
      <path fill={defs.gpuShroud} stroke={colors.outline} strokeWidth="1.35" strokeLinejoin="round"
        d="M-21-39L0-13L21-39ZM-21 39L0 11L21 39Z"/>
      <path stroke={colors.gpuAccent} strokeWidth="1.2" strokeLinecap="round" opacity=".7"
        d="M-78-34H-28M28-34H78"/>
      {/* Vertical machined accent ribs flanking the shroud */}
      <path stroke={colors.gpuShroudShade} strokeWidth="2.4" strokeLinecap="round"
        d="M-79-22V22M79-22V22"/>
      {/* Dual large cooling fans nestled inside the cavity */}
      <FanRotor angle={angle} colors={colors} cx={-42} cy={-1} r={22.5}/>
      <FanRotor angle={angle} colors={colors} cx={42} cy={-1} r={22.5}/>
      {/* Subtle bright green status strip on top-left shroud edge with neon halo */}
      <rect x="-76" y="-34.5" width="12" height="2.6" rx="1.3" fill={colors.lamp} opacity=".85"/>
      <motion.g style={{ opacity }}>
        <rect x="-77" y="-35.5" width="14" height="4.6" rx="2" fill={colors.activeLamp}
          opacity={defs.isDark ? '.82' : '.68'} filter={`url(#${defs.glow})`}/>
        <rect x="-76" y="-34.5" width="12" height="2.6" rx="1.3" fill={colors.activeLamp}/>
        <rect x="-74" y="-33.9" width="8" height="1.1" rx=".5" fill={colors.lampCore} opacity=".85"/>
      </motion.g>
    </g>
  </g>
}

function FrontPanel({ hoverTime, colors, defs }: { hoverTime: MotionValue<number>, colors: Palette, defs: GpuDefs }) {
  const bF = -94
  const bB = -76
  const aL = -98
  const aR = 98
  const cH = 66
  const [cx, cy] = proj(0, bF, cH / 2)
  const sweep = useTransform(() => {
    const t = hoverTime.get()
    return t < 0 ? 0 : .65 + .35 * Math.sin(t * 2 * Math.PI / 900)
  })

  return <g>
    {/* Top rim, right machined end bevel, and front faceplate */}
    <path fill={defs.chassisSide} stroke={colors.outline} strokeWidth="2.05" strokeLinejoin="round"
      d={boxFace(aR, bF, 0, aR, bB, 0, aR, bB, cH, aR, bF, cH)}/>
    <path fill={defs.chassisTop} stroke={colors.outline} strokeWidth="2.05" strokeLinejoin="round"
      d={boxFace(aL, bF, cH, aR, bF, cH, aR, bB, cH, aL, bB, cH)}/>
    <path fill={defs.chassisFront} stroke={colors.outline} strokeWidth="2.15" strokeLinejoin="round"
      d={boxFace(aL, bF, 0, aR, bF, 0, aR, bF, cH, aL, bF, cH)}/>
    {/* Crisp front-top bezel bevel catchlight */}
    <path stroke={colors.bevelLight} strokeWidth="1.25" strokeLinecap="round" opacity={defs.isDark ? .42 : .9}
      d={`M${pt(aL + 2, bF, cH - 1.2)}L${pt(aR - 2, bF, cH - 1.2)}`}/>
    {/* Front details in isometric faceplate plane */}
    <g transform={`translate(${cx} ${cy}) matrix(1 ${slope} 0 1 0 0)`}>
      {/* Left rack-ear seam line */}
      <path d="M-84-32V32M84-32V32" stroke={colors.gpuAccent} strokeWidth="1" opacity=".45"/>
      {/* Dense perforated mesh vent grid (16 x 5) */}
      <g fill={colors.vent} opacity=".82">
        {Array.from({ length: 5 }, (_, r) =>
          Array.from({ length: 16 }, (_, c) =>
            <rect key={`${r}-${c}`} x={-76 + c * 5.2} y={-22 + r * 5.1} width="2.9" height="2.7" rx=".45"/>
          )
        )}
      </g>
      {/* Left power button & bright green status LEDs with soft glow */}
      <circle cx="-71" cy="14" r="4.1" fill="none" stroke={colors.outline} strokeWidth="1.45"/>
      <circle cx="-71" cy="14" r="3.4" fill={colors.lamp} opacity={defs.isDark ? '.45' : '.32'} filter={`url(#${defs.glow})`}/>
      <circle cx="-71" cy="14" r="2.2" fill={colors.lamp}/>
      <motion.g style={{ opacity: sweep }}>
        <circle cx="-71" cy="14" r="4.5" fill={colors.activeLamp} opacity={defs.isDark ? '.82' : '.65'} filter={`url(#${defs.glow})`}/>
        <circle cx="-71" cy="14" r="2.4" fill={colors.activeLamp}/>
        <circle cx="-71" cy="13.5" r="1" fill={colors.lampCore} opacity=".85"/>
      </motion.g>
      <circle cx="-60" cy="14" r="3" fill={colors.lamp} opacity={defs.isDark ? '.4' : '.28'} filter={`url(#${defs.glow})`}/>
      <circle cx="-60" cy="14" r="1.8" fill={colors.lamp}/>
      <circle cx="-53" cy="14" r="1.8" fill={colors.lamp} opacity=".7"/>
      {/* Front I/O ports (USB-C + 2x USB-A) */}
      <rect x="-14" y="13" width="9.5" height="3.2" rx="1.6" fill={colors.chip}/>
      <rect x="2" y="12.5" width="11" height="4.2" rx=".7" fill={colors.chip}/>
      <rect x="18" y="12.5" width="11" height="4.2" rx=".7" fill={colors.chip}/>
      {/* GPU / AI chip badge icon */}
      <g transform="translate(56 0)" stroke={colors.chip} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        <rect x="-11.5" y="-11.5" width="23" height="23" rx="3" fill="none"/>
        <rect x="-5.5" y="-5.5" width="11" height="11" rx="1.2" fill={colors.chip} stroke="none"/>
        <path d="M-6-11.5v-5M0-11.5v-5M6-11.5v-5M-6 11.5v5M0 11.5v5M6 11.5v5M-11.5-6h-5M-11.5 0h-5M-11.5 6h-5M11.5-6h5M11.5 0h5M11.5 6h5"/>
      </g>
    </g>
  </g>
}

function RackHandle({ a, colors }: { a: number, colors: Palette }) {
  // Chunky 3D extruded rack-mount handle bolted flush onto the front bezel ear
  const halfW = 3.5
  const a0 = a - halfW
  const a1 = a + halfW
  const bBase = -94
  const bOut = -112
  const cTop = 55
  const cBot = 11
  const arm = 7
  const bar = 6.5

  // Outer U-loop profile helper at a given `a` plane
  const loopPath = (plane: number) =>
    `M${pt(plane, bBase, cTop)}L${pt(plane, bOut + 3, cTop)}Q${pt(plane, bOut, cTop)} ${pt(plane, bOut, cTop - 5)}
      L${pt(plane, bOut, cBot + 5)}Q${pt(plane, bOut, cBot)} ${pt(plane, bOut + 3, cBot)}
      L${pt(plane, bBase, cBot)}L${pt(plane, bBase, cBot + arm)}L${pt(plane, bOut + bar, cBot + arm)}
      L${pt(plane, bOut + bar, cTop - arm)}L${pt(plane, bBase, cTop - arm)}Z`

  return <g stroke={colors.outline} strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round">
    {/* Mounting flange plate flush on bezel */}
    <path fill={colors.handleSide} d={boxFace(a0 - 2.5, bBase, cBot - 3, a1 + 2.5, bBase, cBot - 3, a1 + 2.5, bBase, cTop + 3, a0 - 2.5, bBase, cTop + 3)}/>
    {/* Back plane thickness of handle loop */}
    <path fill={colors.handleSide} d={loopPath(a0)}/>
    {/* Top bridge thickness */}
    <path fill={colors.chassisTop} d={boxFace(a0, bBase, cTop, a1, bBase, cTop, a1, bOut + 3, cTop, a0, bOut + 3, cTop)}/>
    {/* Outer front grip face thickness */}
    <path fill={colors.handleSide} d={boxFace(a0, bOut, cBot + 5, a1, bOut, cBot + 5, a1, bOut, cTop - 5, a0, bOut, cTop - 5)}/>
    {/* Inside bottom arm shelf */}
    <path fill={colors.chassisTop} d={boxFace(a0, bBase, cBot + arm, a1, bBase, cBot + arm, a1, bOut + bar, cBot + arm, a0, bOut + bar, cBot + arm)}/>
    {/* Main visible front-facing handle U-loop */}
    <path fill={colors.handle} d={loopPath(a1)}/>
    {/* Mounting bolts */}
    <circle cx={proj(a, bBase, cTop - 3.5)[0]} cy={proj(a, bBase, cTop - 3.5)[1]} r="1.4" fill={colors.outline} stroke="none"/>
    <circle cx={proj(a, bBase, cBot + 3.5)[0]} cy={proj(a, bBase, cBot + 3.5)[1]} r="1.4" fill={colors.outline} stroke="none"/>
  </g>
}

function SideCables({ colors }: { colors: Palette }) {
  const c1 = `M${pt(98, 12, 42)}C${pt(126, 12, 42)} ${pt(130, 12, 24)} ${pt(130, 12, 1)}`
  const c2 = `M${pt(98, 32, 42)}C${pt(126, 32, 42)} ${pt(130, 32, 24)} ${pt(130, 32, 1)}`
  const g1 = proj(98, 12, 42)
  const g2 = proj(98, 32, 42)
  return <g>
    {/* Subtle soft cable shadows on the base platform */}
    <path d={`M${pt(98, 12, 0)}L${pt(130, 12, 0)}`} stroke={colors.shadow} strokeWidth="6" strokeLinecap="round" opacity=".08"/>
    <path d={`M${pt(98, 32, 0)}L${pt(130, 32, 0)}`} stroke={colors.shadow} strokeWidth="6" strokeLinecap="round" opacity=".08"/>
    {/* Grommets tilted flush with the right chassis wall */}
    <ellipse transform={`translate(${g1[0]} ${g1[1]}) matrix(1 ${-slope} 0 1 0 0)`} rx="4.2" ry="5.2" fill={colors.chassisInner} stroke={colors.outline} strokeWidth="1.5"/>
    <ellipse transform={`translate(${g2[0]} ${g2[1]}) matrix(1 ${-slope} 0 1 0 0)`} rx="4.2" ry="5.2" fill={colors.chassisInner} stroke={colors.outline} strokeWidth="1.5"/>
    {/* Grommets on base platform */}
    <ellipse cx={proj(130, 12, 0)[0]} cy={proj(130, 12, 0)[1]} rx="6.5" ry="3.6" fill={colors.screw} stroke={colors.outline} strokeWidth="1.4"/>
    <ellipse cx={proj(130, 32, 0)[0]} cy={proj(130, 32, 0)[1]} rx="6.5" ry="3.6" fill={colors.screw} stroke={colors.outline} strokeWidth="1.4"/>
    {/* Braided cables */}
    <path d={c1} fill="none" stroke={colors.outline} strokeWidth="6.4" strokeLinecap="round"/>
    <path d={c1} fill="none" stroke={colors.cable} strokeWidth="4" strokeLinecap="round"/>
    <path d={c1} fill="none" stroke={colors.cableHighlight} strokeWidth="1.2" strokeLinecap="round" opacity=".75"/>
    <path d={c2} fill="none" stroke={colors.outline} strokeWidth="6.4" strokeLinecap="round"/>
    <path d={c2} fill="none" stroke={colors.cable} strokeWidth="4" strokeLinecap="round"/>
    <path d={c2} fill="none" stroke={colors.cableHighlight} strokeWidth="1.2" strokeLinecap="round" opacity=".75"/>
  </g>
}

function RearCables({ colors }: { colors: Palette }) {
  const bStart = 70
  const r1 = `M${pt(41, bStart, 119)}C${pt(41, 108, 130)} ${pt(41, 114, 96)} ${pt(41, 108, 42)}`
  const r2 = `M${pt(60, bStart, 119)}C${pt(60, 112, 132)} ${pt(60, 118, 94)} ${pt(60, 110, 42)}`
  return <g fill="none" strokeLinecap="round">
    <path d={r1} stroke={colors.outline} strokeWidth="6.2"/>
    <path d={r1} stroke={colors.cable} strokeWidth="3.8"/>
    <path d={r1} stroke={colors.cableHighlight} strokeWidth="1.1" opacity=".7"/>
    <path d={r2} stroke={colors.outline} strokeWidth="6.2"/>
    <path d={r2} stroke={colors.cable} strokeWidth="3.8"/>
    <path d={r2} stroke={colors.cableHighlight} strokeWidth="1.1" opacity=".7"/>
  </g>
}

function Clock({ hoverTime, angle }: { hoverTime: MotionValue<number>, angle: MotionValue<number> }) {
  const fanSpeed = useRef(.38)
  useAnimationFrame((_, delta) => {
    const hoverElapsed = hoverTime.get()
    const hovering = hoverElapsed >= 0
    const fanCycle = 2800
    const fanProgress = hovering ? (hoverElapsed % fanCycle) / fanCycle : 0
    const acceleration = Math.sin(Math.PI * fanProgress) ** 2
    const targetSpeed = .38 + .4 * acceleration
    fanSpeed.current += (targetSpeed - fanSpeed.current) * (1 - Math.exp(-delta / 240))
    angle.set((angle.get() + fanSpeed.current * delta) % 360)
    if (hovering) hoverTime.set(hoverElapsed + delta)
  })
  return null
}

export type GPUProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

// Ordered back-to-front along b so each front GPU overlaps the one behind it.
const gpuPositions = [60, 22, -16, -54]
const indicatorInterval = 160
const sweepDuration = gpuPositions.length * indicatorInterval + 320

export default function GPU({ theme = 'system', paused = false, style, ...props }: GPUProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const isDark = colors === dark
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused
  const hoverTime = useMotionValue(-1)
  const angle = useMotionValue(0)
  const cWall = 60
  const aL = -98
  const aR = 98
  const bF = -76
  const bB = 96

  const baseTopId = `gpu-base-top-${uid}`
  const chassisTopId = `gpu-ch-top-${uid}`
  const chassisFrontId = `gpu-ch-front-${uid}`
  const chassisSideId = `gpu-ch-side-${uid}`
  const shroudId = `gpu-shroud-${uid}`
  const gpuTopId = `gpu-top-${uid}`
  const gpuSideId = `gpu-side-${uid}`
  const cavityId = `gpu-cavity-${uid}`
  const glowId = `gpu-glow-${uid}`

  const defs: GpuDefs = {
    baseTop: `url(#${baseTopId})`,
    chassisTop: `url(#${chassisTopId})`,
    chassisFront: `url(#${chassisFrontId})`,
    chassisSide: `url(#${chassisSideId})`,
    gpuShroud: `url(#${shroudId})`,
    gpuTop: `url(#${gpuTopId})`,
    gpuSide: `url(#${gpuSideId})`,
    gpuCavity: `url(#${cavityId})`,
    glow: glowId,
    isDark
  }

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric quad-GPU server chassis with spinning cooling fans"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTopStops[0]}/>
        <stop offset="100%" stopColor={colors.baseTopStops[1]}/>
      </linearGradient>
      <linearGradient id={chassisTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.chassisTopStops[0]}/>
        <stop offset="100%" stopColor={colors.chassisTopStops[1]}/>
      </linearGradient>
      <linearGradient id={chassisFrontId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.chassisFrontStops[0]}/>
        <stop offset="100%" stopColor={colors.chassisFrontStops[1]}/>
      </linearGradient>
      <linearGradient id={chassisSideId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.chassisSideStops[0]}/>
        <stop offset="100%" stopColor={colors.chassisSideStops[1]}/>
      </linearGradient>
      <linearGradient id={shroudId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.gpuShroudStops[0]}/>
        <stop offset="52%" stopColor={colors.gpuShroudStops[1]}/>
        <stop offset="100%" stopColor={colors.gpuShroudStops[2]}/>
      </linearGradient>
      <linearGradient id={gpuTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.gpuTopStops[0]}/>
        <stop offset="100%" stopColor={colors.gpuTopStops[1]}/>
      </linearGradient>
      <linearGradient id={gpuSideId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.gpuSideStops[0]}/>
        <stop offset="100%" stopColor={colors.gpuSideStops[1]}/>
      </linearGradient>
      <linearGradient id={cavityId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.gpuCavityStops[0]}/>
        <stop offset="100%" stopColor={colors.gpuCavityStops[1]}/>
      </linearGradient>
      <filter id={glowId} x="-80%" y="-120%" width="260%" height="340%">
        <feGaussianBlur stdDeviation="3"/>
      </filter>
    </defs>
    {running && <Clock hoverTime={hoverTime} angle={angle}/>}
    <motion.g className="gpu-art" transform="translate(330 356)"
      onHoverStart={() => { if (running) hoverTime.set(0) }}
      onHoverEnd={() => hoverTime.set(-1)}>
      {/* Rounded base platform */}
      <BasePlate width={288} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}
        topFill={defs.baseTop} rimHighlight={colors.bevelLight} isDark={isDark}/>
      {/* Multi-layered grounded contact shadow beneath chassis */}
      <path fill={colors.shadow} opacity={isDark ? .2 : .055}
        d={boxFace(aL - 9, -104, 0, aR + 14, -104, 0, aR + 16, bB + 9, 0, aL - 9, bB + 9, 0)}/>
      <path fill={colors.shadow} opacity={isDark ? .3 : .1}
        d={boxFace(aL - 3, -97, 0, aR + 6, -97, 0, aR + 8, bB + 3, 0, aL - 3, bB + 3, 0)}/>
      {/* Four corner mounting dimples on platform */}
      {([
        [-120, -120], [120, -120], [-120, 120], [120, 120]
      ] as Point[]).map(([a, b], i) => {
        const [x, y] = proj(a, b, 0)
        return <ellipse key={i} cx={x} cy={y} rx="8" ry="4.2" fill={colors.screw} stroke={colors.outline} strokeWidth="1.4" opacity=".82"/>
      })}
      {/* Rear power cables tucked cleanly behind the rear chassis wall */}
      <RearCables colors={colors}/>
      {/* Chassis dark interior floor */}
      <path fill={colors.chassisFloor} stroke={colors.outline} strokeWidth="1.6"
        d={boxFace(aL, bF, 0, aR, bF, 0, aR, bB, 0, aL, bB, 0)}/>
      {/* Rear chassis wall (drawn behind GPU cards) */}
      <path fill={colors.chassisInner} stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round"
        d={boxFace(aL, bB - 8, 0, aR, bB - 8, 0, aR, bB - 8, cWall, aL, bB - 8, cWall)}/>
      <path fill={defs.chassisTop} stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round"
        d={boxFace(aL, bB - 8, cWall, aR, bB - 8, cWall, aR, bB, cWall, aL, bB, cWall)}/>
      {/* Left chassis inner side wall with subtle vertical stiffening ribs */}
      <path fill={colors.chassisInner} stroke={colors.outline} strokeWidth="1.8" strokeLinejoin="round"
        d={boxFace(aL + 8, bF, 0, aL + 8, bB - 8, 0, aL + 8, bB - 8, cWall, aL + 8, bF, cWall)}/>
      {[-60, -22, 16, 54].map(b =>
        <path key={b} stroke={colors.chassisInnerLight} strokeWidth="1.6" d={`M${pt(aL + 8, b, 4)}L${pt(aL + 8, b, cWall - 4)}`}/>
      )}
      <path fill={defs.chassisTop} stroke={colors.outline} strokeWidth="1.8" strokeLinejoin="round"
        d={boxFace(aL, bF, cWall, aL + 8, bF, cWall, aL + 8, bB, cWall, aL, bB, cWall)}/>
      {/* 4 GPU cards rendered back-to-front */}
      {gpuPositions.map((bFront, idx) =>
        <GpuCard key={bFront} bFront={bFront} index={gpuPositions.length - 1 - idx}
          angle={angle} hoverTime={hoverTime} colors={colors} defs={defs}/>
      )}
      {/* Right chassis outer side wall */}
      <path fill={defs.chassisSide} stroke={colors.outline} strokeWidth="2.05" strokeLinejoin="round"
        d={boxFace(aR, bF, 0, aR, bB, 0, aR, bB, cWall, aR, bF, cWall)}/>
      <path fill={defs.chassisTop} stroke={colors.outline} strokeWidth="1.85" strokeLinejoin="round"
        d={boxFace(aR - 8, bF, cWall, aR, bF, cWall, aR, bB, cWall, aR - 8, bB, cWall)}/>
      {/* Side braided cables exiting right wall down into platform */}
      <SideCables colors={colors}/>
      {/* Front faceplate with vents, LEDs, USB ports & chip icon */}
      <FrontPanel hoverTime={hoverTime} colors={colors} defs={defs}/>
      {/* Extruded 3D rack-mount handles bolted onto front bezel ears */}
      <RackHandle a={-90} colors={colors}/>
      <RackHandle a={90} colors={colors}/>
    </motion.g>
  </svg>
}
