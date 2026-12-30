import { useRef, useSyncExternalStore, type SVGProps } from 'react'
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
  pcbTop: '#e7ebf0',
  pcbLeft: '#d5dbe3',
  pcbRight: '#c3cbd5',
  trace: '#aeb6c2',
  via: '#6d7580',
  socketTop: '#f5f7fa',
  socketLeft: '#e4e8ee',
  socketRight: '#cfd5dd',
  dimmTop: '#ffffff',
  dimmLeft: '#f7f9fb',
  dimmRight: '#e1e5ec',
  chipIdle: '#dde2e9',
  chipActive: '#343B44',
  pin: '#8a93a0',
  cubeTop: '#ffffff',
  cubeLeft: '#f3f5f8',
  cubeRight: '#dfe4eb',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  pcbTop: '#3a3f47',
  pcbLeft: '#2d3138',
  pcbRight: '#23272d',
  trace: '#676f7c',
  via: '#9aa3b0',
  socketTop: '#434952',
  socketLeft: '#353a42',
  socketRight: '#272b32',
  dimmTop: '#4c525c',
  dimmLeft: '#3c414a',
  dimmRight: '#2c3037',
  chipIdle: '#5a626e',
  chipActive: '#1a1e24',
  pin: '#8a93a0',
  cubeTop: '#4f5661',
  cubeLeft: '#3d434c',
  cubeRight: '#2d323a',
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

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.8 }: {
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

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

function bell(p: number, start: number, peak: number, end: number) {
  if (p <= start || p >= end) return 0
  if (p < peak) return easeInOut((p - start) / (peak - start))
  return 1 - easeInOut((p - peak) / (end - peak))
}

// 6 DRAM chip centers along the a-axis (grouped 3 left + 3 right)
const CHIP_POSITIONS = [-56, -37, -18, 18, 37, 56] as const

function DramChip({ aC, bFace, index, progress, animated, colors }: {
  aC: number, bFace: number, index: number, progress: MotionValue<number>,
  animated?: boolean, colors: Palette
}) {
  const fillStart = .08 + index * .055
  const fillEnd = fillStart + .065
  const clearStart = .76 + (5 - index) * .032
  const clearEnd = clearStart + .055

  const activeOpacity = useTransform(progress, p => {
    if (!animated) return 0
    if (p < fillStart) return 0
    if (p < fillEnd) return easeInOut((p - fillStart) / (fillEnd - fillStart))
    if (p < clearStart) return 1
    if (p < clearEnd) return 1 - easeInOut((p - clearStart) / (clearEnd - clearStart))
    return 0
  })

  const writeFlash = useTransform(progress, p => (animated ? bell(p, fillStart, fillStart + .032, fillEnd + .04) : 0))

  const chipPath = boxFace(
    aC - 6.5, bFace, 58,
    aC + 6.5, bFace, 58,
    aC + 6.5, bFace, 94,
    aC - 6.5, bFace, 94
  )

  return <g>
    <path d={chipPath} fill={colors.chipIdle} stroke={colors.outline} strokeWidth="1.45" strokeLinejoin="round"/>
    {animated && <>
      <motion.path d={chipPath} fill={colors.chipActive} stroke={colors.outline} strokeWidth="1.45"
        strokeLinejoin="round" style={{ opacity: activeOpacity }}/>
      <motion.path d={chipPath} fill="none" stroke={colors.activeLamp} strokeWidth="2.1"
        strokeLinejoin="round" style={{ opacity: writeFlash }}/>
    </>}
  </g>
}

function DimmModule({ bC, animated, progress, colors }: {
  bC: number, animated?: boolean, progress: MotionValue<number>, colors: Palette
}) {
  const bFace = bC - 6
  return <g>
    {/* DIMM socket rail */}
    <RoundedBox aC={0} bC={bC} ha={90} hb={13} c0={15} c1={29} r={4}
      top={colors.socketTop} left={colors.socketLeft} right={colors.socketRight}
      outline={colors.outline} strokeWidth={1.7}/>
    {/* Back-left retention clip */}
    <RoundedBox aC={-82} bC={bC} ha={8} hb={10} c0={26} c1={62} r={4}
      top={colors.dimmTop} left={colors.socketLeft} right={colors.socketRight}
      outline={colors.outline} strokeWidth={1.65}/>
    {/* Tall thin RAM stick PCB */}
    <RoundedBox aC={0} bC={bC} ha={73} hb={6} c0={26} c1={116} r={3.5}
      top={colors.dimmTop} left={colors.dimmLeft} right={colors.dimmRight}
      outline={colors.outline} strokeWidth={1.8}/>
    {/* 6 DRAM chips on front face */}
    {CHIP_POSITIONS.map((aC, i) => (
      <DramChip key={aC} aC={aC} bFace={bFace} index={i} progress={progress} animated={animated} colors={colors}/>
    ))}
    {/* Vertical contact pins along bottom edge */}
    {CHIP_POSITIONS.map(aC => {
      const [x0, y0] = proj(aC, bFace, 32)
      const [x1, y1] = proj(aC, bFace, 50)
      return <line key={aC} x1={x0} y1={y0} x2={x1} y2={y1}
        stroke={colors.pin} strokeWidth="3.2" strokeLinecap="round"/>
    })}
    {/* Front-right retention clip */}
    <RoundedBox aC={82} bC={bC} ha={8} hb={10} c0={26} c1={62} r={4}
      top={colors.dimmTop} left={colors.socketLeft} right={colors.socketRight}
      outline={colors.outline} strokeWidth={1.65}/>
  </g>
}

const cycleDuration = 5000

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.8 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type CacheProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function Cache({ theme = 'system', paused = false, style, ...props }: CacheProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing populated DRAM chips & the cache-hit data cube popped out on the board
  const progress = useMotionValue(.56)
  const hovering = useMotionValue(0)

  // Cache-hit data cube pops smoothly up out of the PCB once all 6 chips are filled (0.44–0.78)
  const cubeOpacity = useTransform(progress, p => {
    if (p < .44 || p > .82) return 0
    if (p < .54) return easeInOut((p - .44) / .10)
    if (p > .72) return 1 - easeInOut((p - .72) / .10)
    return 1
  })
  const cubeTransform = useTransform(progress, p => {
    if (p < .44) return 'matrix(1, 0, 0, 1, 0, 18)'
    if (p < .56) {
      const t = easeInOut((p - .44) / .12)
      return `matrix(1, 0, 0, 1, 0, ${(18 * (1 - t)).toFixed(2)})`
    }
    if (p > .72) {
      const t = easeInOut(Math.min(1, (p - .72) / .10))
      return `matrix(1, 0, 0, 1, 0, ${(14 * t).toFixed(2)})`
    }
    return 'matrix(1, 0, 0, 1, 0, 0)'
  })

  // Neon green trace & via pulse when cache hit fires
  const traceGlow = useTransform(progress, p => bell(p, .40, .54, .76))

  const traceCoords = [-66, -42, 42, 66]

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric dual-DIMM memory cache with animated DRAM chips and cache-hit data block"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="cache-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Motherboard PCB slab */}
      <RoundedBox aC={0} bC={0} ha={112} hb={112} c0={0} c1={15} r={16}
        top={colors.pcbTop} left={colors.pcbLeft} right={colors.pcbRight}
        outline={colors.outline} strokeWidth={2}/>

      {/* PCB traces + circular via pads extending forward from the front DIMM */}
      {traceCoords.map(a => {
        const [x0, y0] = proj(a, -16, 15.5)
        const [x1, y1] = proj(a, -74, 15.5)
        return <g key={a}>
          <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={colors.trace} strokeWidth="2.4" strokeLinecap="round"/>
          <motion.line x1={x0} y1={y0} x2={x1} y2={y1} stroke={colors.lamp} strokeWidth="2.6" strokeLinecap="round"
            style={{ opacity: traceGlow }}/>
          <ellipse cx={x1} cy={y1} rx="4.8" ry="2.8" fill={colors.via}/>
          <motion.ellipse cx={x1} cy={y1} rx="4.8" ry="2.8" fill={colors.activeLamp} style={{ opacity: traceGlow }}/>
        </g>
      })}

      {/* Back DIMM module */}
      <DimmModule bC={46} progress={progress} colors={colors}/>

      {/* Front active DIMM module */}
      <DimmModule bC={-2} animated progress={progress} colors={colors}/>

      {/* Cache-hit 3D data cube popping up between the PCB traces */}
      <motion.g style={{ transform: cubeTransform, opacity: cubeOpacity }}>
        <RoundedBox aC={0} bC={-58} ha={17} hb={17} c0={15} c1={45} r={5}
          top={colors.cubeTop} left={colors.cubeLeft} right={colors.cubeRight}
          outline={colors.outline} strokeWidth={1.8}/>
        {/* Subtle neon green top indicator dot on the cached data block */}
        <motion.ellipse cx={proj(0, -58, 45.5)[0]} cy={proj(0, -58, 45.5)[1]} rx="5.5" ry="3.2"
          fill={colors.activeLamp} style={{ opacity: traceGlow }}/>
      </motion.g>
    </motion.g>
  </svg>
}
