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
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#686f79'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#565d67',
  plinthTopLight: '#f6f8fb',
  plinthTopShade: '#e6ebf1',
  plinthLeft: '#e3e8ef',
  plinthRight: '#cdd4df',
  bevelHi: '#ffffff',
  archFrontLight: '#ffffff',
  archFrontShade: '#edf1f6',
  archSideLight: '#e4e8ef',
  archSideMid: '#d5dce5',
  archSideDark: '#bfc7d3',
  archOpening: '#343B44',
  archOpeningDeep: '#252b33',
  archJamb: '#48515e',
  trackGroove: '#dce2ea',
  trackDot: '#9ba4b2',
  shuttleTopLight: '#ffffff',
  shuttleTopShade: '#eef2f6',
  shuttleLeft: '#edf0f5',
  shuttleRight: '#d6dce5',
  shuttleDish: '#e1e6ee',
  sphereHi: '#626c7a',
  sphereMid: '#343B44',
  sphereDark: '#1f242b',
  dotIdle: '#c3cad5',
  dotRing: '#9ba4b2',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#14171c',
  outline: '#a8a8a8',
  plinthTopLight: '#424852',
  plinthTopShade: '#343942',
  plinthLeft: '#323740',
  plinthRight: '#24282f',
  bevelHi: '#697280',
  archFrontLight: '#4c535f',
  archFrontShade: '#3c424d',
  archSideLight: '#3c424d',
  archSideMid: '#2f343d',
  archSideDark: '#23272e',
  archOpening: '#1a1e24',
  archOpeningDeep: '#12151a',
  archJamb: '#2b3038',
  trackGroove: '#343a43',
  trackDot: '#6a7382',
  shuttleTopLight: '#565e6b',
  shuttleTopShade: '#444b56',
  shuttleLeft: '#3d434e',
  shuttleRight: '#2b3038',
  shuttleDish: '#323842',
  sphereHi: '#7b8594',
  sphereMid: '#3e4652',
  sphereDark: '#1c2026',
  dotIdle: '#505866',
  dotRing: '#768090',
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

// Exact tangent angle where the semicircular arch aligns with the +b isometric extrusion vector
const ARCH_TAN = Math.atan(1 / (2 * slope))

interface GateSpec {
  id: string
  aC: number
  ha: number
  cSpring: number
  haOpen: number
  cOpenSpring: number
  cDot: number
}

const PLINTH_C1 = 14
const ARCH_B0 = 50
const ARCH_B1 = 82
const RAIL_B = -56

const GATES: readonly GateSpec[] = [
  { id: 'small', aC: -72, ha: 25, cSpring: 86, haOpen: 14.5, cOpenSpring: 48, cDot: 83 },
  { id: 'medium', aC: -4, ha: 29, cSpring: 114, haOpen: 16.5, cOpenSpring: 58, cDot: 103 },
  { id: 'large', aC: 70, ha: 33, cSpring: 146, haOpen: 18.5, cOpenSpring: 70, cDot: 127 }
]

// Build mathematically exact isometric front face, 3D extruded barrel+side wall, bevel rim, and recessed opening
function buildArchGeometry(gate: GateSpec) {
  const { aC, ha, cSpring, haOpen, cOpenSpring } = gate
  const c0 = PLINTH_C1
  const b0 = ARCH_B0
  const b1 = ARCH_B1
  const steps = 28

  const archPt = (radius: number, springC: number, theta: number, b: number): Point =>
    proj(aC - radius * Math.cos(theta), b, springC + radius * Math.sin(theta))

  // Front face contour
  const frontPts: Point[] = [proj(aC - ha, b0, c0)]
  for (let i = 0; i <= steps; i++) {
    frontPts.push(archPt(ha, cSpring, (Math.PI * i) / steps, b0))
  }
  frontPts.push(proj(aC + ha, b0, c0))
  const frontFace = `M${fmt(frontPts[0])}` + frontPts.slice(1).map(p => `L${fmt(p)}`).join('') + 'Z'

  // Crisp inner bevel highlight along the upper front arch
  const bevelPts: Point[] = []
  for (let i = 2; i <= steps - 2; i++) {
    bevelPts.push(archPt(ha - 3.2, cSpring, (Math.PI * i) / steps, b0))
  }
  const frontBevel = `M${fmt(bevelPts[0])}` + bevelPts.slice(1).map(p => `L${fmt(p)}`).join('')

  // 3D extruded curved barrel roof + right side wall from exact tangent point ARCH_TAN to PI
  const tanSteps = 18
  const backArc: Point[] = []
  const frontArcRev: Point[] = []
  for (let i = 0; i <= tanSteps; i++) {
    const theta = ARCH_TAN + ((Math.PI - ARCH_TAN) * i) / tanSteps
    backArc.push(archPt(ha, cSpring, theta, b1))
    frontArcRev.push(archPt(ha, cSpring, theta, b0))
  }
  const sidePts: Point[] = [
    frontArcRev[0],
    ...backArc,
    proj(aC + ha, b1, c0),
    proj(aC + ha, b0, c0),
    ...frontArcRev.slice().reverse()
  ]
  const sideWall = `M${fmt(sidePts[0])}` + sidePts.slice(1).map(p => `L${fmt(p)}`).join('') + 'Z'

  // Recessed arch opening on front face
  const openPts: Point[] = [proj(aC - haOpen, b0, c0)]
  for (let i = 0; i <= 22; i++) {
    openPts.push(archPt(haOpen, cOpenSpring, (Math.PI * i) / 22, b0))
  }
  openPts.push(proj(aC + haOpen, b0, c0))
  const openingPath = `M${fmt(openPts[0])}` + openPts.slice(1).map(p => `L${fmt(p)}`).join('') + 'Z'

  // Deep interior back wall shifted +16 along b for 3D tunnel depth inside the opening clip
  const deepB = b0 + 16
  const deepPts: Point[] = [proj(aC - haOpen, deepB, c0)]
  for (let i = 0; i <= 22; i++) {
    deepPts.push(archPt(haOpen, cOpenSpring, (Math.PI * i) / 22, deepB))
  }
  deepPts.push(proj(aC + haOpen, deepB, c0))
  const deepOpeningPath = `M${fmt(deepPts[0])}` + deepPts.slice(1).map(p => `L${fmt(p)}`).join('') + 'Z'

  // Contact shadow footprint under the arch on the plinth top
  const shadowPath = `M${pt(aC - ha - 2, b0 - 3, c0)}L${pt(aC + ha + 4, b0 - 3, c0)}` +
    `L${pt(aC + ha + 4, b1 + 3, c0)}L${pt(aC - ha - 2, b1 + 3, c0)}Z`

  return { frontFace, frontBevel, sideWall, openingPath, deepOpeningPath, shadowPath }
}

const ARCH_GEOMS = GATES.map(buildArchGeometry)

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)
const easeOut = (t: number) => 1 - (1 - t) ** 3

const cycleDuration = 5400

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

// Compute shuttle a-position and sphere (a, b, c, opacity, scale) for a given normalized progress p in [0, 1)
function sampleRouter(p: number) {
  const scaled = p * 3
  const slot = Math.floor(scaled) % 3
  const t = scaled - Math.floor(scaled)

  const prevA = GATES[(slot + 2) % 3].aC
  const currA = GATES[slot].aC

  // Shuttle slides from previous gate to current gate during t in [0, 0.24], then holds
  const shuttleA = t < 0.24 ? prevA + (currA - prevA) * easeInOut(t / 0.24) : currA

  // Sphere rides on shuttle during [0, 0.34], launches forward into arch during [0.34, 0.74]
  let sphereA = shuttleA
  let sphereB = RAIL_B
  let sphereC = 23 // resting on shuttle cradle top (c=11) + sphere radius (12)
  let sphereOpacity = 1
  let sphereScale = 1

  if (t < 0.12) {
    // New sphere materializes smoothly onto the shuttle cradle
    const k = easeOut(t / 0.12)
    sphereOpacity = k
    sphereScale = 0.55 + 0.45 * k
  } else if (t >= 0.34 && t < 0.76) {
    const k = easeInOut((t - 0.34) / 0.42)
    sphereA = currA
    sphereB = RAIL_B + (60 - RAIL_B) * k
    // Gentle hop onto the raised plinth (c=14) as b crosses the plinth edge (b=30)
    const climb = k < 0.65 ? 0 : easeInOut(Math.min(1, (k - 0.65) / 0.20))
    const hop = Math.sin(k * Math.PI) * 5
    sphereC = 23 + climb * 4 + hop
    // Fade smoothly as the sphere enters the dark portal interior (b > 44)
    if (sphereB > 44) {
      sphereOpacity = Math.max(0, 1 - (sphereB - 44) / 15)
    }
  } else if (t >= 0.76) {
    sphereOpacity = 0
  }

  return { slot, t, shuttleA, sphereA, sphereB, sphereC, sphereOpacity, sphereScale }
}

function gateGlowAmount(p: number, gateIndex: number) {
  const scaled = p * 3
  const slot = Math.floor(scaled) % 3
  if (slot !== gateIndex) return 0
  const t = scaled - Math.floor(scaled)
  if (t < 0.42 || t >= 0.94) return 0
  if (t < 0.54) return easeInOut((t - 0.42) / 0.12)
  if (t < 0.80) return 1
  return 1 - easeInOut((t - 0.80) / 0.14)
}

function laneGlowAmount(p: number, gateIndex: number) {
  const scaled = p * 3
  const slot = Math.floor(scaled) % 3
  if (slot !== gateIndex) return 0
  const t = scaled - Math.floor(scaled)
  if (t < 0.26 || t >= 0.86) return 0
  if (t < 0.36) return easeInOut((t - 0.26) / 0.10)
  if (t < 0.70) return 1
  return 1 - easeInOut((t - 0.70) / 0.16)
}

function ModelArch({ gate, geom, index, progress, colors, frontGradId, sideGradId, glowId, clipId }: {
  gate: GateSpec, geom: ReturnType<typeof buildArchGeometry>, index: number,
  progress: MotionValue<number>, colors: Palette,
  frontGradId: string, sideGradId: string, glowId: string, clipId: string
}) {
  const active = useTransform(progress, p => gateGlowAmount(p, index))
  const haloOpacity = useTransform(active, v => v * 0.75)
  const [dotX, dotY] = proj(gate.aC, ARCH_B0, gate.cDot)

  return <g>
    {/* Contact shadow on plinth top */}
    <path d={geom.shadowPath} fill={colors.shadow} opacity=".10"/>

    {/* 3D extruded barrel roof + right side wall */}
    <path d={geom.sideWall} fill={`url(#${sideGradId})`} stroke={colors.outline} strokeWidth="2" strokeLinejoin="round"/>

    {/* Front-left arch face */}
    <path d={geom.frontFace} fill={`url(#${frontGradId})`} stroke={colors.outline} strokeWidth="2" strokeLinejoin="round"/>

    {/* Crisp top-arch inner bevel highlight */}
    <path d={geom.frontBevel} fill="none" stroke={colors.bevelHi} strokeWidth="1.4" strokeLinecap="round" opacity=".68"/>

    {/* Recessed dark grey arch opening with 3D interior jamb depth */}
    <path d={geom.openingPath} fill={colors.archJamb}/>
    <g clipPath={`url(#${clipId})`}>
      <path d={geom.deepOpeningPath} fill={colors.archOpeningDeep}/>
      {/* Subtle inner floor horizon line */}
      <line x1={proj(gate.aC - gate.haOpen, ARCH_B0, PLINTH_C1)[0]}
        y1={proj(gate.aC - gate.haOpen, ARCH_B0, PLINTH_C1)[1]}
        x2={proj(gate.aC - gate.haOpen, ARCH_B0 + 16, PLINTH_C1)[0]}
        y2={proj(gate.aC - gate.haOpen, ARCH_B0 + 16, PLINTH_C1)[1]}
        stroke={colors.outline} strokeWidth="1.2" opacity=".45"/>
    </g>
    <path d={geom.openingPath} fill="none" stroke={colors.outline} strokeWidth="1.8" strokeLinejoin="round"/>

    {/* Circular status indicator dot centered above arch opening (isometrically sheared on front-left face) */}
    <g transform={`matrix(1 ${slope} 0 1 ${dotX.toFixed(2)} ${dotY.toFixed(2)})`}>
      <motion.circle cx="0" cy="0" r="8.5" fill={colors.lamp} filter={`url(#${glowId})`}
        style={{ opacity: haloOpacity }}/>
      <circle cx="0" cy="0" r="6.8" fill={colors.dotIdle} stroke={colors.dotRing} strokeWidth="1.5"/>
      <motion.circle cx="0" cy="0" r="6.6" fill={colors.activeLamp} stroke={colors.lamp} strokeWidth="1.4"
        style={{ opacity: active }}/>
    </g>
  </g>
}

function BranchTrack({ gate, index, progress, colors, glowId }: {
  gate: GateSpec, index: number, progress: MotionValue<number>, colors: Palette, glowId: string
}) {
  const active = useTransform(progress, p => laneGlowAmount(p, index))
  const haloOpacity = useTransform(active, v => v * 0.6)
  const [x0, y0] = proj(gate.aC, RAIL_B, 0.5)
  const [x1, y1] = proj(gate.aC, 30, 0.5)
  const [px0, py0] = proj(gate.aC, 32, PLINTH_C1 + 0.4)
  const [px1, py1] = proj(gate.aC, ARCH_B0 - 1, PLINTH_C1 + 0.4)

  const basePath = `M${x0.toFixed(2)} ${y0.toFixed(2)}L${x1.toFixed(2)} ${y1.toFixed(2)}`
  const plinthPath = `M${px0.toFixed(2)} ${py0.toFixed(2)}L${px1.toFixed(2)} ${py1.toFixed(2)}`

  return <g strokeLinecap="round">
    {/* Recessed BasePlate track groove + dotted markers */}
    <path d={basePath} stroke={colors.trackGroove} strokeWidth="9"/>
    <path d={basePath} stroke={colors.trackDot} strokeWidth="3.2" strokeDasharray="1.5 9.5"/>
    {/* Active neon green lane glow */}
    <motion.path d={basePath} stroke={colors.lamp} strokeWidth="7" filter={`url(#${glowId})`}
      style={{ opacity: haloOpacity }}/>
    <motion.path d={basePath} stroke={colors.activeLamp} strokeWidth="3.4" strokeDasharray="1.5 9.5"
      style={{ opacity: active }}/>

    {/* Continuation guide dots across the plinth top into the arch opening */}
    <path d={plinthPath} stroke={colors.trackDot} strokeWidth="2.8" strokeDasharray="1.5 8" opacity=".7"/>
    <motion.path d={plinthPath} stroke={colors.activeLamp} strokeWidth="3.2" strokeDasharray="1.5 8"
      style={{ opacity: active }}/>
  </g>
}

export type ModelRouterProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function ModelRouter({ theme = 'system', paused = false, style, ...props }: ModelRouterProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start mid-route at the Medium portal with sphere launching along the glowing center lane
  const progress = useMotionValue(0.50)
  const hovering = useMotionValue(0)

  // Shuttle lateral slide along the front rail (a-axis)
  const shuttleTransform = useTransform(progress, p => {
    const { shuttleA } = sampleRouter(p)
    const [dx, dy] = proj(shuttleA, 0, 0)
    return `matrix(1, 0, 0, 1, ${dx.toFixed(2)}, ${dy.toFixed(2)})`
  })

  // Sphere 3D position & opacity/scale
  const sphereTransform = useTransform(progress, p => {
    const { sphereA, sphereB, sphereC, sphereScale } = sampleRouter(p)
    const [x, y] = proj(sphereA, sphereB, sphereC)
    return `matrix(${sphereScale.toFixed(3)}, 0, 0, ${sphereScale.toFixed(3)}, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })
  const sphereOpacity = useTransform(progress, p => sampleRouter(p).sphereOpacity)

  // Soft shadow beneath sphere as it travels along the track
  const sphereShadowTransform = useTransform(progress, p => {
    const { sphereA, sphereB } = sampleRouter(p)
    const shadowC = sphereB > 30 ? PLINTH_C1 + 0.5 : (sphereB < -36 ? 11.5 : 0.8)
    const [x, y] = proj(sphereA, sphereB, shadowC)
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, ${y.toFixed(2)})`
  })
  const sphereShadowOpacity = useTransform(progress, p => sampleRouter(p).sphereOpacity * 0.22)

  // Plinth geometry
  const plinthAC = 2, plinthBC = 64, plinthHA = 114, plinthHB = 34, plinthR = 10
  const plinthShadow = (() => {
    const a0 = plinthAC - plinthHA - 4
    const a1 = plinthAC + plinthHA + 4
    const b0 = plinthBC - plinthHB - 4
    const b1 = plinthBC + plinthHB + 4
    const r = plinthR + 2
    return `M${pt(a0 + r, b0, -1)}L${pt(a1 - r, b0, -1)}Q${pt(a1, b0, -1)} ${pt(a1, b0 + r, -1)}
      L${pt(a1, b1 - r, -1)}Q${pt(a1, b1, -1)} ${pt(a1 - r, b1, -1)}
      L${pt(a0 + r, b1, -1)}Q${pt(a0, b1, -1)} ${pt(a0, b1 - r, -1)}
      L${pt(a0, b0 + r, -1)}Q${pt(a0, b0, -1)} ${pt(a0 + r, b0, -1)}Z`
  })()

  const plinthRim = (() => {
    const a0 = plinthAC - plinthHA + 4
    const a1 = plinthAC + plinthHA - 4
    const b0 = plinthBC - plinthHB + 4
    const b1 = plinthBC + plinthHB - 4
    const r = plinthR - 3
    return `M${pt(a0 + r, b0, PLINTH_C1)}L${pt(a1 - r, b0, PLINTH_C1)}Q${pt(a1, b0, PLINTH_C1)} ${pt(a1, b0 + r, PLINTH_C1)}
      L${pt(a1, b1 - r, PLINTH_C1)}Q${pt(a1, b1, PLINTH_C1)} ${pt(a1 - r, b1, PLINTH_C1)}
      L${pt(a0 + r, b1, PLINTH_C1)}Q${pt(a0, b1, PLINTH_C1)} ${pt(a0, b1 - r, PLINTH_C1)}
      L${pt(a0, b0 + r, PLINTH_C1)}Q${pt(a0, b0, PLINTH_C1)} ${pt(a0 + r, b0, PLINTH_C1)}Z`
  })()

  // Front lateral rail path connecting Small (-72) to Large (+70) at b = RAIL_B
  const [railX0, railY0] = proj(GATES[0].aC, RAIL_B, 0.5)
  const [railX1, railY1] = proj(GATES[2].aC, RAIL_B, 0.5)
  const frontRailPath = `M${railX0.toFixed(2)} ${railY0.toFixed(2)}L${railX1.toFixed(2)} ${railY1.toFixed(2)}`

  // Shuttle cradle dish center at (0, RAIL_B, 11.2)
  const [dishX, dishY] = proj(0, RAIL_B, 11.2)

  // Unique SVG defs IDs
  const plinthTopGradId = `mr-plinth-top-${uid}`
  const archFrontGradId = `mr-arch-front-${uid}`
  const archSideGradId = `mr-arch-side-${uid}`
  const shuttleTopGradId = `mr-shuttle-top-${uid}`
  const sphereGradId = `mr-sphere-${uid}`
  const glowId = `mr-glow-${uid}`
  const openClipIds = GATES.map(g => `mr-open-${g.id}-${uid}`)

  return <svg viewBox="0 0 660 611" fill="none" role="img"
    aria-label="Isometric animated model router dispatching a charcoal sphere across Small, Medium, and Large model portals"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={plinthTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.plinthTopLight}/>
        <stop offset="100%" stopColor={colors.plinthTopShade}/>
      </linearGradient>
      <linearGradient id={archFrontGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.archFrontLight}/>
        <stop offset="100%" stopColor={colors.archFrontShade}/>
      </linearGradient>
      <linearGradient id={archSideGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.archSideLight}/>
        <stop offset="45%" stopColor={colors.archSideMid}/>
        <stop offset="100%" stopColor={colors.archSideDark}/>
      </linearGradient>
      <linearGradient id={shuttleTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.shuttleTopLight}/>
        <stop offset="100%" stopColor={colors.shuttleTopShade}/>
      </linearGradient>
      <radialGradient id={sphereGradId} cx="34%" cy="30%" r="68%">
        <stop offset="0%" stopColor={colors.sphereHi}/>
        <stop offset="48%" stopColor={colors.sphereMid}/>
        <stop offset="100%" stopColor={colors.sphereDark}/>
      </radialGradient>
      <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3.4"/>
      </filter>
      {ARCH_GEOMS.map((geom, i) => (
        <clipPath key={GATES[i].id} id={openClipIds[i]}>
          <path d={geom.openingPath}/>
        </clipPath>
      ))}
    </defs>

    {running && <Clock progress={progress} hovering={hovering}/>}

    <motion.g className="model-router-art" transform="translate(330 398)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Soft contact shadow beneath back-right plinth */}
      <path d={plinthShadow} fill={colors.shadow} opacity={colors === dark ? '.24' : '.09'}/>

      {/* Raised rectangular plinth along the back-right edge */}
      <RoundedBox aC={plinthAC} bC={plinthBC} ha={plinthHA} hb={plinthHB} c0={0} c1={PLINTH_C1} r={plinthR}
        top={`url(#${plinthTopGradId})`} left={colors.plinthLeft} right={colors.plinthRight}
        outline={colors.outline} strokeWidth={2}/>
      <path d={plinthRim} fill="none" stroke={colors.bevelHi} strokeWidth="1.2" opacity=".6"/>

      {/* Front recessed lateral rail + 3 dotted branch tracks leading into the 3 arches */}
      <g strokeLinecap="round">
        <path d={frontRailPath} stroke={colors.trackGroove} strokeWidth="10"/>
        <path d={frontRailPath} stroke={colors.trackDot} strokeWidth="3.2" strokeDasharray="1.5 9.5"/>
      </g>
      {GATES.map((gate, i) => (
        <BranchTrack key={gate.id} gate={gate} index={i} progress={progress} colors={colors} glowId={glowId}/>
      ))}

      {/* Three graduated arched model portals (Small -> Medium -> Large) */}
      {GATES.map((gate, i) => (
        <ModelArch key={gate.id} gate={gate} geom={ARCH_GEOMS[i]} index={i} progress={progress}
          colors={colors} frontGradId={archFrontGradId} sideGradId={archSideGradId}
          glowId={glowId} clipId={openClipIds[i]}/>
      ))}

      {/* Sliding rounded square white router shuttle platform along front rail */}
      <motion.g style={{ transform: shuttleTransform }}>
        {/* Shuttle soft contact shadow on BasePlate */}
        <path fill={colors.shadow} opacity={colors === dark ? '.26' : '.10'}
          d={`M${pt(-24, RAIL_B - 22, 0)}L${pt(24, RAIL_B - 22, 0)}L${pt(24, RAIL_B + 22, 0)}L${pt(-24, RAIL_B + 22, 0)}Z`}/>
        <RoundedBox aC={0} bC={RAIL_B} ha={21} hb={19} c0={1} c1={11} r={6}
          top={`url(#${shuttleTopGradId})`} left={colors.shuttleLeft} right={colors.shuttleRight}
          outline={colors.outline} strokeWidth={1.85}/>
        {/* Recessed circular sphere cradle dish on shuttle top */}
        <ellipse cx={dishX} cy={dishY} rx="13.5" ry="7.2" fill={colors.shuttleDish}
          stroke={colors.outline} strokeWidth="1.2" opacity=".85"/>
      </motion.g>

      {/* Dark charcoal 3D sphere shadow + glossy sphere */}
      <motion.g style={{ transform: sphereShadowTransform, opacity: sphereShadowOpacity }}>
        <ellipse cx="0" cy="0" rx="11" ry="5.8" fill={colors.shadow}/>
      </motion.g>
      <motion.g style={{ transform: sphereTransform, opacity: sphereOpacity }}>
        <circle cx="0" cy="0" r="12.5" fill={`url(#${sphereGradId})`} stroke={colors.outline} strokeWidth="1.4"/>
        {/* Crisp studio specular highlight */}
        <ellipse cx="-4.2" cy="-4.4" rx="3.4" ry="2.2" transform="rotate(-28 -4.2 -4.4)"
          fill="#ffffff" opacity=".48"/>
      </motion.g>
    </motion.g>
  </svg>
}
