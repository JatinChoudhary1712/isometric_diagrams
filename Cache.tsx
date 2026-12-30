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
const poly = (pts: Point[]) => `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`
const boxFace = (
  a0: number, b0: number, c0: number,
  a1: number, b1: number, c1: number,
  a2: number, b2: number, c2: number,
  a3: number, b3: number, c3: number
) => poly([proj(a0, b0, c0), proj(a1, b1, c1), proj(a2, b2, c2), proj(a3, b3, c3)])

const light = {
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#686f79'],
  baseTop: ['#ffffff', '#eef1f6'],
  pinstripe: '#c9ced6',
  highlight: '#ffffff',
  shadow: '#2b323b',
  outline: '#565d67',
  pcbTopGrad: ['#eef1f5', '#dce2ea'],
  pcbTop: '#e7ebf0',
  pcbLeft: '#d5dbe3',
  pcbRight: '#c3cbd5',
  trace: '#aeb6c2',
  via: '#6d7580',
  socketTop: '#f5f7fa',
  socketLeft: '#e4e8ee',
  socketRight: '#cfd5dd',
  dimmTopGrad: ['#ffffff', '#eef2f6'],
  dimmLeftGrad: ['#fafbfd', '#eaeef4'],
  dimmTop: '#ffffff',
  dimmLeft: '#f7f9fb',
  dimmRight: '#e1e5ec',
  chipIdle: '#dde2e9',
  chipActiveGrad: ['#414a56', '#2b313a'],
  chipActive: '#343B44',
  pin: '#8a93a0',
  pinHighlight: '#c6cdd6',
  cubeTopGrad: ['#ffffff', '#eef2f7'],
  cubeTop: '#ffffff',
  cubeLeft: '#f3f5f8',
  cubeRight: '#dfe4eb',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  baseTop: ['#383838', '#2b2b2b'],
  pinstripe: '#606060',
  highlight: '#ffffff',
  shadow: '#000',
  outline: '#a8a8a8',
  pcbTopGrad: ['#434953', '#31363e'],
  pcbTop: '#3a3f47',
  pcbLeft: '#2d3138',
  pcbRight: '#23272d',
  trace: '#676f7c',
  via: '#9aa3b0',
  socketTop: '#434952',
  socketLeft: '#353a42',
  socketRight: '#272b32',
  dimmTopGrad: ['#565d68', '#424852'],
  dimmLeftGrad: ['#444a54', '#333840'],
  dimmTop: '#4c525c',
  dimmLeft: '#3c414a',
  dimmRight: '#2c3037',
  chipIdle: '#5a626e',
  chipActiveGrad: ['#232830', '#14171c'],
  chipActive: '#1a1e24',
  pin: '#8a93a0',
  pinHighlight: '#b5bdc8',
  cubeTopGrad: ['#5a626e', '#444b55'],
  cubeTop: '#4f5661',
  cubeLeft: '#3d434c',
  cubeRight: '#2d323a',
  lamp: '#00ff66',
  activeLamp: '#66ff99'
}

type Palette = typeof light

function BasePlate({ width, height, corner, palette, topFill, pinstripe, highlight, isDark }: {
  width: number, height: number, corner: number, palette: string[], topFill?: string, pinstripe: string, highlight: string, isDark: boolean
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

  const topPath = `M${edge} 0${frontRight(0)}${frontLeft(0)}
      Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
      L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
      L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`

  return <g stroke={outline} strokeWidth="2.3" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={topFill ?? top} d={topPath}/>
    <path transform="scale(.986)" fill="none" stroke={highlight} strokeOpacity={isDark ? '.08' : '.72'} strokeWidth="1.2" d={topPath}/>
    <path transform="scale(.945)" fill="none" stroke={pinstripe} strokeWidth="1.5" d={topPath}/>
  </g>
}

function RoundedBox({ aC, bC, ha, hb, c0, c1, r, top, left, right, outline, strokeWidth = 1.8, rimHighlight }: {
  aC: number, bC: number, ha: number, hb: number, c0: number, c1: number, r: number,
  top: string, left: string, right: string, outline: string, strokeWidth?: number, rimHighlight?: string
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

  const topHighlight =
    `M${pt(a0 + r, b0, c1 - .8)}L${pt(a1 - r, b0, c1 - .8)}Q${pt(a1, b0, c1 - .8)} ${pt(a1, b0 + r, c1 - .8)}
     L${pt(a1, b1 - r, c1 - .8)}`

  return <g stroke={outline} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round">
    <path fill={left} stroke="none" d={leftWall}/>
    <path fill={right} stroke="none" d={rightWall}/>
    <path fill="none" d={outerRim}/>
    <path fill={top} d={buildTopLoop(c1)}/>
    {rimHighlight && <path fill="none" stroke={rimHighlight} strokeWidth="1.05" d={topHighlight}/>}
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

function DramChip({ aC, bFace, index, progress, animated, phaseOffset = 0, colors, chipActiveFill, glowFilter }: {
  aC: number, bFace: number, index: number, progress: MotionValue<number>,
  animated?: boolean, phaseOffset?: number, colors: Palette, chipActiveFill: string, glowFilter: string
}) {
  const fillStart = .06 + index * .052 + phaseOffset
  const fillEnd = fillStart + .065
  const clearStart = .75 + (5 - index) * .032 + phaseOffset * .6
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
  const topBevel = `M${pt(aC - 5.2, bFace, 92.4)}L${pt(aC + 5.2, bFace, 92.4)}`

  return <g>
    <path d={chipPath} fill={colors.chipIdle} stroke={colors.outline} strokeWidth="1.45" strokeLinejoin="round"/>
    {animated && <>
      <motion.path d={chipPath} fill={chipActiveFill} stroke={colors.outline} strokeWidth="1.45"
        strokeLinejoin="round" style={{ opacity: activeOpacity }}/>
      <motion.path d={topBevel} fill="none" stroke={colors.highlight} strokeOpacity=".22" strokeWidth="1"
        strokeLinecap="round" style={{ opacity: activeOpacity }}/>
      <motion.path d={chipPath} fill="none" stroke={colors.activeLamp} strokeWidth="2.4"
        strokeLinejoin="round" filter={glowFilter} style={{ opacity: writeFlash }}/>
    </>}
  </g>
}

function DimmModule({ bC, animated, reverse = false, phaseOffset = 0, progress, colors, dimmTopFill, dimmLeftFill, chipActiveFill, glowFilter, rimHighlight }: {
  bC: number, animated?: boolean, reverse?: boolean, phaseOffset?: number, progress: MotionValue<number>, colors: Palette,
  dimmTopFill: string, dimmLeftFill: string, chipActiveFill: string, glowFilter: string, rimHighlight: string
}) {
  const bFace = bC - 6
  return <g>
    {/* Subtle socket contact shadow on the PCB */}
    <path fill={colors.shadow} opacity=".11"
      d={boxFace(-92, bC - 15, 15.2, 93, bC - 15, 15.2, 93, bC + 15, 15.2, -92, bC + 15, 15.2)}/>
    {/* DIMM socket rail */}
    <RoundedBox aC={0} bC={bC} ha={90} hb={13} c0={15} c1={29} r={4}
      top={colors.socketTop} left={colors.socketLeft} right={colors.socketRight}
      outline={colors.outline} strokeWidth={1.7} rimHighlight={rimHighlight}/>
    {/* Back-left retention clip */}
    <RoundedBox aC={-82} bC={bC} ha={8} hb={10} c0={26} c1={62} r={4}
      top={dimmTopFill} left={colors.socketLeft} right={colors.socketRight}
      outline={colors.outline} strokeWidth={1.65}/>
    {/* Tall thin RAM stick PCB */}
    <RoundedBox aC={0} bC={bC} ha={73} hb={6} c0={26} c1={116} r={3.5}
      top={dimmTopFill} left={dimmLeftFill} right={colors.dimmRight}
      outline={colors.outline} strokeWidth={1.8} rimHighlight={rimHighlight}/>
    {/* 6 DRAM chips on front face */}
    {CHIP_POSITIONS.map((aC, i) => (
      <DramChip key={aC} aC={aC} bFace={bFace} index={reverse ? CHIP_POSITIONS.length - 1 - i : i} progress={progress} animated={animated}
        phaseOffset={phaseOffset} colors={colors} chipActiveFill={chipActiveFill} glowFilter={glowFilter}/>
    ))}
    {/* Vertical contact pins along bottom edge with subtle metallic highlight */}
    {CHIP_POSITIONS.map(aC => {
      const [x0, y0] = proj(aC, bFace, 32)
      const [x1, y1] = proj(aC, bFace, 50)
      return <g key={aC}>
        <line x1={x0} y1={y0} x2={x1} y2={y1}
          stroke={colors.pin} strokeWidth="3.2" strokeLinecap="round"/>
        <line x1={x0 - .6} y1={y0 - 2} x2={x1 - .6} y2={y1 + 2}
          stroke={colors.pinHighlight} strokeWidth=".9" strokeLinecap="round" opacity=".7"/>
      </g>
    })}
    {/* Front-right retention clip */}
    <RoundedBox aC={82} bC={bC} ha={8} hb={10} c0={26} c1={62} r={4}
      top={dimmTopFill} left={colors.socketLeft} right={colors.socketRight}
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
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const isDarkTheme = theme === 'system' ? prefersDark : theme === 'dark'
  const colors = isDarkTheme ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing populated DRAM chips & the cache-hit data cube popped out on the board
  const progress = useMotionValue(.56)
  const hovering = useMotionValue(0)

  // Cache-hit data cube glides smoothly from left to right along the a-axis (parallel to the DIMM) once all 6 chips are filled
  const cubeOpacity = useTransform(progress, p => {
    if (p < .42 || p > .84) return 0
    if (p < .50) return easeInOut((p - .42) / .08)
    if (p > .76) return 1 - easeInOut((p - .76) / .08)
    return 1
  })
  const cubeTransform = useTransform(progress, p => {
    const t = p <= .42 ? 0 : p >= .84 ? 1 : easeInOut((p - .42) / .42)
    const da = -78 + 156 * t
    return `matrix(1, 0, 0, 1, ${da.toFixed(2)}, ${(da * slope).toFixed(2)})`
  })

  // Neon green trace & via pulse when cache hit fires
  const traceGlow = useTransform(progress, p => bell(p, .40, .54, .76))

  const traceCoords = [-66, -42, 42, 66]

  const baseTopId = `cache-btop-${uid}`
  const pcbTopId = `cache-pcb-${uid}`
  const dimmTopId = `cache-dtop-${uid}`
  const dimmLeftId = `cache-dleft-${uid}`
  const chipActId = `cache-chip-${uid}`
  const cubeTopId = `cache-cube-${uid}`
  const shadowFilterId = `cache-shd-${uid}`
  const glowFilterId = `cache-glow-${uid}`
  const rimHighlight = isDarkTheme ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)'

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric dual-DIMM memory cache with animated DRAM chips and cache-hit data block"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTop[0]}/>
        <stop offset="100%" stopColor={colors.baseTop[1]}/>
      </linearGradient>
      <linearGradient id={pcbTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.pcbTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.pcbTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={dimmTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.dimmTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.dimmTopGrad[1]}/>
      </linearGradient>
      <linearGradient id={dimmLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.dimmLeftGrad[0]}/>
        <stop offset="100%" stopColor={colors.dimmLeftGrad[1]}/>
      </linearGradient>
      <linearGradient id={chipActId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.chipActiveGrad[0]}/>
        <stop offset="100%" stopColor={colors.chipActiveGrad[1]}/>
      </linearGradient>
      <linearGradient id={cubeTopId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.cubeTopGrad[0]}/>
        <stop offset="100%" stopColor={colors.cubeTopGrad[1]}/>
      </linearGradient>
      <filter id={shadowFilterId} x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur stdDeviation="4.5"/>
      </filter>
      <filter id={glowFilterId} x="-45%" y="-45%" width="190%" height="190%">
        <feGaussianBlur stdDeviation="3.2" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="cache-art" transform="translate(330 374)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} topFill={`url(#${baseTopId})`}
        pinstripe={colors.pinstripe} highlight={colors.highlight} isDark={isDarkTheme}/>

      {/* Soft contact shadow under motherboard PCB */}
      <path fill={colors.shadow} opacity={isDarkTheme ? '.26' : '.10'} filter={`url(#${shadowFilterId})`}
        d={boxFace(-116, -116, -2, 118, -116, -2, 118, 118, -2, -116, 118, -2)}/>

      {/* Motherboard PCB slab */}
      <RoundedBox aC={0} bC={0} ha={112} hb={112} c0={0} c1={15} r={16}
        top={`url(#${pcbTopId})`} left={colors.pcbLeft} right={colors.pcbRight}
        outline={colors.outline} strokeWidth={2} rimHighlight={rimHighlight}/>

      {/* PCB traces + circular via pads extending forward from the front DIMM */}
      {traceCoords.map(a => {
        const [x0, y0] = proj(a, -16, 15.5)
        const [x1, y1] = proj(a, -74, 15.5)
        return <g key={a}>
          <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={colors.trace} strokeWidth="2.4" strokeLinecap="round"/>
          <motion.line x1={x0} y1={y0} x2={x1} y2={y1} stroke={colors.lamp} strokeWidth="2.8" strokeLinecap="round"
            filter={`url(#${glowFilterId})`} style={{ opacity: traceGlow }}/>
          <ellipse cx={x1} cy={y1} rx="4.8" ry="2.8" fill={colors.via}/>
          <motion.ellipse cx={x1} cy={y1} rx="5.2" ry="3.1" fill={colors.activeLamp}
            filter={`url(#${glowFilterId})`} style={{ opacity: traceGlow }}/>
        </g>
      })}

      {/* Back active DIMM module (opposite direction: fills right-to-left, clears left-to-right) */}
      <DimmModule bC={46} animated reverse phaseOffset={.026} progress={progress} colors={colors}
        dimmTopFill={`url(#${dimmTopId})`} dimmLeftFill={`url(#${dimmLeftId})`}
        chipActiveFill={`url(#${chipActId})`} glowFilter={`url(#${glowFilterId})`} rimHighlight={rimHighlight}/>

      {/* Front active DIMM module */}
      <DimmModule bC={-2} animated progress={progress} colors={colors}
        dimmTopFill={`url(#${dimmTopId})`} dimmLeftFill={`url(#${dimmLeftId})`}
        chipActiveFill={`url(#${chipActId})`} glowFilter={`url(#${glowFilterId})`} rimHighlight={rimHighlight}/>

      {/* Cache-hit 3D data cube popping up between the PCB traces */}
      <motion.g style={{ transform: cubeTransform, opacity: cubeOpacity }}>
        <path fill={colors.shadow} opacity={isDarkTheme ? '.28' : '.12'}
          d={boxFace(-19, -76, 15.3, 21, -76, 15.3, 21, -39, 15.3, -19, -39, 15.3)}/>
        <RoundedBox aC={0} bC={-58} ha={17} hb={17} c0={15} c1={45} r={5}
          top={`url(#${cubeTopId})`} left={colors.cubeLeft} right={colors.cubeRight}
          outline={colors.outline} strokeWidth={1.8} rimHighlight={rimHighlight}/>
        {/* Glowing neon green top indicator dot on the cached data block */}
        <motion.ellipse cx={proj(0, -58, 45.5)[0]} cy={proj(0, -58, 45.5)[1]} rx="5.5" ry="3.2"
          fill={colors.activeLamp} filter={`url(#${glowFilterId})`} style={{ opacity: traceGlow }}/>
      </motion.g>
    </motion.g>
  </svg>
}
