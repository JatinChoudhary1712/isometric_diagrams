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
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#565d67',
  cubeTopStops: ['#eceff5', '#dce1ea'],
  cubeLeftStops: ['#dde2eb', '#cfd6e0'],
  cubeRightStops: ['#ccd3de', '#bac3d0'],
  lidStops: ['#ffffff', '#eef1f6'],
  drawerLeftFill: '#ffffff',
  drawerRightFill: '#f1f4f8',
  drawerBevel: '#ffffff',
  drawerHandle: '#77808e',
  shaftWellStops: ['#1c2128', '#303742'],
  shaftRim: '#ffffff',
  botTopStops: ['#ffffff', '#eff2f7'],
  botLeftStops: ['#f8f9fc', '#e7ebf2'],
  botRightStops: ['#e4e9f0', '#cfd6e1'],
  bevelLight: '#ffffff',
  cable: '#4e5662',
  binTopStops: ['#4d5765', '#3c4450'],
  binLeftStops: ['#3a424d', '#2d343e'],
  binRightStops: ['#2c323b', '#20252c'],
  binOutline: '#22272e',
  binHandle: '#c8d0db',
  barIdle: '#9ca5b2',
  barDark: '#343B44',
  lamp: '#00e65c',
  activeLamp: '#5aff8f',
  lampCore: '#e8fff0'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#000',
  outline: '#a8a8a8',
  cubeTopStops: ['#454b56', '#373c45'],
  cubeLeftStops: ['#353a43', '#2a2e36'],
  cubeRightStops: ['#282c34', '#1e2228'],
  lidStops: ['#545b67', '#444a54'],
  drawerLeftFill: '#4d535f',
  drawerRightFill: '#3e444e',
  drawerBevel: '#6a7280',
  drawerHandle: '#9aa3b0',
  shaftWellStops: ['#0d1014', '#1c2028'],
  shaftRim: '#6d7684',
  botTopStops: ['#585f6c', '#474d58'],
  botLeftStops: ['#444a55', '#363b44'],
  botRightStops: ['#343942', '#262b32'],
  bevelLight: '#757e8e',
  cable: '#9aa3b0',
  binTopStops: ['#2c323b', '#1f242b'],
  binLeftStops: ['#20252c', '#161a20'],
  binRightStops: ['#161a20', '#0e1115'],
  binOutline: '#c2c9d4',
  binHandle: '#dfe4eb',
  barIdle: '#78818f',
  barDark: '#e2e7ef',
  lamp: '#00ff66',
  activeLamp: '#78ffab',
  lampCore: '#eafff2'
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

function roundedDiamondPath(aC: number, bC: number, ha: number, hb: number, c: number, r: number) {
  const a0 = aC - ha
  const a1 = aC + ha
  const b0 = bC - hb
  const b1 = bC + hb
  return `M${pt(a0 + r, b0, c)}L${pt(a1 - r, b0, c)}Q${pt(a1, b0, c)} ${pt(a1, b0 + r, c)}
    L${pt(a1, b1 - r, c)}Q${pt(a1, b1, c)} ${pt(a1 - r, b1, c)}
    L${pt(a0 + r, b1, c)}Q${pt(a0, b1, c)} ${pt(a0, b1 - r, c)}
    L${pt(a0, b0 + r, c)}Q${pt(a0, b0, c)} ${pt(a0 + r, b0, c)}Z`
}

const easeInOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

function bell(p: number, start: number, peak: number, end: number) {
  if (p <= start || p >= end) return 0
  if (p < peak) return easeInOut((p - start) / (peak - start))
  return 1 - easeInOut((p - peak) / (end - peak))
}

const GRID = [-64, 0, 64] as const
const DRAWER_ROWS = [14, 42, 70] as const

function HoistCable({ x, yTop, yBot, lift, color }: {
  x: number, yTop: number, yBot: number, lift: MotionValue<number>, color: string
}) {
  const y2 = useTransform(lift, c => Math.max(yTop, yBot - c))
  return <motion.line x1={x} y1={yTop} x2={x} y2={y2} stroke={color} strokeWidth="2.4" strokeLinecap="round"/>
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

export type DataWarehouseProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function DataWarehouse({ theme = 'system', paused = false, style, ...props }: DataWarehouseProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start showing the dark charcoal bin hoisted up beneath the analytics rover
  const progress = useMotionValue(.48)
  const hovering = useMotionValue(0)

  // Vertical hoist lift (0 = recessed inside shaft, 48 = elevated under gantry hood)
  const lift = useTransform(progress, p => {
    if (p < .14 || p > .84) return 0
    if (p < .38) return 48 * easeInOut((p - .14) / .24)
    if (p < .62) return 48
    return 48 * (1 - easeInOut((p - .62) / .22))
  })
  const binTransform = useTransform(lift, c => `matrix(1, 0, 0, 1, 0, ${(-c).toFixed(2)})`)

  // Analytics 3-bar chart neon green scan pulse while bin is hoisted (0.34..0.68)
  const bar1Glow = useTransform(progress, p => bell(p, .34, .44, .60))
  const bar2Glow = useTransform(progress, p => bell(p, .40, .50, .66))
  const bar3Glow = useTransform(progress, p => bell(p, .46, .56, .72))
  const scanGlow = useTransform(progress, p => bell(p, .34, .50, .68))

  const isDark = colors === dark
  const cubeTopGradId = `dw-cube-top-${uid}`
  const cubeLeftGradId = `dw-cube-left-${uid}`
  const cubeRightGradId = `dw-cube-right-${uid}`
  const botTopGradId = `dw-bot-top-${uid}`
  const botLeftGradId = `dw-bot-left-${uid}`
  const botRightGradId = `dw-bot-right-${uid}`
  const binTopGradId = `dw-bin-top-${uid}`
  const binLeftGradId = `dw-bin-left-${uid}`
  const binRightGradId = `dw-bin-right-${uid}`
  const lidGradId = `dw-lid-${uid}`
  const shaftWellGradId = `dw-shaft-well-${uid}`
  const glowFilterId = `dw-glow-${uid}`

  // Clip path for the center shaft well so the bin cleanly disappears below the shaft rim at c=102
  const shaftClipId = `dw-shaft-${uid}`
  const [cFLx, cFLy] = proj(-28, -28, 102)
  const [cFEx, cFEy] = proj(28, -28, 102)
  const [cFRx, cFRy] = proj(28, 28, 102)

  // 4 hoist cable corner offsets in (a, b) around the center shaft
  const cableCorners: [number, number][] = [[-22, 22], [22, 22], [-22, -22], [22, -22]]

  const [bhX0, bhY0] = proj(-10, -24, 88)
  const [bhX1, bhY1] = proj(10, -24, 88)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric automated data warehouse cube with top analytics hoist"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={cubeTopGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.cubeTopStops[0]}/>
        <stop offset="100%" stopColor={colors.cubeTopStops[1]}/>
      </linearGradient>
      <linearGradient id={cubeLeftGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.cubeLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.cubeLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={cubeRightGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.cubeRightStops[0]}/>
        <stop offset="100%" stopColor={colors.cubeRightStops[1]}/>
      </linearGradient>
      <linearGradient id={botTopGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.botTopStops[0]}/>
        <stop offset="100%" stopColor={colors.botTopStops[1]}/>
      </linearGradient>
      <linearGradient id={botLeftGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.botLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.botLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={botRightGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.botRightStops[0]}/>
        <stop offset="100%" stopColor={colors.botRightStops[1]}/>
      </linearGradient>
      <linearGradient id={binTopGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.binTopStops[0]}/>
        <stop offset="100%" stopColor={colors.binTopStops[1]}/>
      </linearGradient>
      <linearGradient id={binLeftGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.binLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.binLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={binRightGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.binRightStops[0]}/>
        <stop offset="100%" stopColor={colors.binRightStops[1]}/>
      </linearGradient>
      <linearGradient id={lidGradId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.lidStops[0]}/>
        <stop offset="100%" stopColor={colors.lidStops[1]}/>
      </linearGradient>
      <linearGradient id={shaftWellGradId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.shaftWellStops[0]}/>
        <stop offset="100%" stopColor={colors.shaftWellStops[1]}/>
      </linearGradient>
      <filter id={glowFilterId} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="3"/>
      </filter>
      <clipPath id={shaftClipId}>
        <path d={`M${cFLx - 6} -300H${cFRx + 6}V${cFRy}L${cFEx} ${cFEy}L${cFLx} ${cFLy}L${cFLx - 6} ${cFLy}Z`}/>
      </clipPath>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="data-warehouse-art" transform="translate(330 392)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Multi-layered soft ambient + grounded contact shadow beneath the warehouse cube */}
      <path fill={colors.shadow} opacity={isDark ? '.24' : '.06'}
        d={boxFace(-116, -114, 0, 118, -114, 0, 118, 114, 0, -116, 114, 0)}/>
      <path fill={colors.shadow} opacity={isDark ? '.34' : '.11'}
        d={boxFace(-110, -109, 0, 112, -109, 0, 112, 108, 0, -110, 108, 0)}/>

      {/* Main 3x3x3 Data Warehouse storage cube */}
      <RoundedBox aC={0} bC={0} ha={106} hb={106} c0={0} c1={102} r={8}
        top={`url(#${cubeTopGradId})`} left={`url(#${cubeLeftGradId})`} right={`url(#${cubeRightGradId})`}
        outline={colors.outline} strokeWidth={2}/>

      {/* Subtle top-front rim highlight on the warehouse cube */}
      <path d={`M${pt(-98, -105, 102)}L${pt(98, -105, 102)}`} fill="none"
        stroke={colors.bevelLight} strokeWidth="1.25" strokeLinecap="round" opacity={isDark ? '.38' : '.8'}/>

      {/* 3x3 front-left filing drawers (b = -106) */}
      {GRID.map(a => DRAWER_ROWS.map(c => {
        const [hx0, hy0] = proj(a - 9, -106, c + 14)
        const [hx1, hy1] = proj(a + 9, -106, c + 14)
        return <g key={`fl-${a}-${c}`}>
          <path d={boxFace(a - 24, -106, c, a + 24, -106, c, a + 24, -106, c + 21, a - 24, -106, c + 21)}
            fill={colors.drawerLeftFill} stroke={colors.outline} strokeWidth="1.45" strokeLinejoin="round"/>
          <path d={`M${pt(a - 22, -106, c + 19.6)}L${pt(a + 22, -106, c + 19.6)}`} fill="none"
            stroke={colors.drawerBevel} strokeWidth="1" strokeLinecap="round" opacity={isDark ? '.35' : '.85'}/>
          <line x1={hx0} y1={hy0} x2={hx1} y2={hy1}
            stroke={colors.drawerHandle} strokeWidth="3.2" strokeLinecap="round"/>
        </g>
      }))}

      {/* 3x3 front-right filing drawers (a = +106) */}
      {GRID.map(b => DRAWER_ROWS.map(c => {
        const [hx0, hy0] = proj(106, b - 9, c + 14)
        const [hx1, hy1] = proj(106, b + 9, c + 14)
        return <g key={`fr-${b}-${c}`}>
          <path d={boxFace(106, b - 24, c, 106, b + 24, c, 106, b + 24, c + 21, 106, b - 24, c + 21)}
            fill={colors.drawerRightFill} stroke={colors.outline} strokeWidth="1.45" strokeLinejoin="round"/>
          <path d={`M${pt(106, b - 22, c + 19.6)}L${pt(106, b + 22, c + 19.6)}`} fill="none"
            stroke={colors.drawerBevel} strokeWidth="1" strokeLinecap="round" opacity={isDark ? '.25' : '.65'}/>
          <line x1={hx0} y1={hy0} x2={hx1} y2={hy1}
            stroke={colors.drawerHandle} strokeWidth="3.2" strokeLinecap="round"/>
        </g>
      }))}

      {/* 8 white top bin lids around the center shaft */}
      {GRID.flatMap(a => GRID.map(b => ({ a, b })))
        .filter(({ a, b }) => !(a === 0 && b === 0))
        .map(({ a, b }) => (
          <path key={`lid-${a}-${b}`} d={roundedDiamondPath(a, b, 26, 26, 102.5, 5)}
            fill={`url(#${lidGradId})`} stroke={colors.outline} strokeWidth="1.5" strokeLinejoin="round"/>
        ))}

      {/* Recessed center shaft well with depth gradient & front-lip catchlight */}
      <path d={roundedDiamondPath(0, 0, 27, 27, 102.5, 4)}
        fill={`url(#${shaftWellGradId})`} stroke={colors.outline} strokeWidth="1.65" strokeLinejoin="round"/>
      <path d={`M${pt(-24, -27.5, 102.5)}L${pt(24, -27.5, 102.5)}L${pt(27.5, 24, 102.5)}`} fill="none"
        stroke={colors.shaftRim} strokeWidth="1.2" strokeLinecap="round" opacity={isDark ? '.45' : '.85'}/>

      {/* Subtle contact shadow under the rear analytics rover on the top deck */}
      <path fill={colors.shadow} opacity={isDark ? '.32' : '.10'}
        d={boxFace(-31, 28, 102.6, 32, 28, 102.6, 32, 85, 102.6, -31, 85, 102.6)}/>

      {/* Rear analytics rover body seated behind the center shaft (aC=0, bC=56) */}
      <RoundedBox aC={0} bC={56} ha={28} hb={26} c0={102} c1={158} r={7}
        top={`url(#${botTopGradId})`} left={`url(#${botLeftGradId})`} right={`url(#${botRightGradId})`}
        outline={colors.outline} strokeWidth={1.85}/>

      {/* 3-bar analytics chart on the rover's front-right face (a = +28) */}
      {[
        { b: 46, h: 14, glow: bar1Glow, isTall: false },
        { b: 56, h: 24, glow: bar2Glow, isTall: false },
        { b: 66, h: 35, glow: bar3Glow, isTall: true }
      ].map(({ b, h, glow, isTall }, i) => {
        const [x0, y0] = proj(28, b, 112)
        const [x1, y1] = proj(28, b, 112 + h)
        return <g key={i}>
          <line x1={x0} y1={y0} x2={x1} y2={y1}
            stroke={isTall ? colors.barDark : colors.barIdle} strokeWidth="5.4" strokeLinecap="round"/>
          <motion.g style={{ opacity: glow }}>
            <line x1={x0} y1={y0} x2={x1} y2={y1}
              stroke={colors.lamp} strokeWidth="7.5" strokeLinecap="round"
              opacity={isDark ? '.78' : '.62'} filter={`url(#${glowFilterId})`}/>
            <line x1={x0} y1={y0} x2={x1} y2={y1}
              stroke={colors.lamp} strokeWidth="5.4" strokeLinecap="round"/>
            <line x1={x0} y1={y0} x2={x1} y2={y1}
              stroke={colors.activeLamp} strokeWidth="2.8" strokeLinecap="round"/>
            <line x1={x0} y1={y0} x2={x1} y2={y1}
              stroke={colors.lampCore} strokeWidth="1.2" strokeLinecap="round" opacity=".88"/>
          </motion.g>
        </g>
      })}

      {/* 2 back hoist cables retracting smoothly with the bin */}
      {cableCorners.slice(0, 2).map(([ca, cb], i) => {
        const [x0, y0] = proj(ca, cb, 150)
        const [, yBot] = proj(ca, cb, 102)
        return <HoistCable key={`cb-${i}`} x={x0} yTop={y0} yBot={yBot} lift={lift} color={colors.cable}/>
      })}

      {/* Animated dark charcoal data bin lifting smoothly out of the center shaft */}
      <g clipPath={`url(#${shaftClipId})`}>
        <motion.g style={{ transform: binTransform }}>
          <RoundedBox aC={0} bC={0} ha={24} hb={24} c0={70} c1={104} r={4}
            top={`url(#${binTopGradId})`} left={`url(#${binLeftGradId})`} right={`url(#${binRightGradId})`}
            outline={colors.binOutline} strokeWidth={1.7}/>
          {/* Front bin handle bar with neon green scan highlight & halo */}
          <line x1={bhX0} y1={bhY0} x2={bhX1} y2={bhY1}
            stroke={colors.binHandle} strokeWidth="4.2" strokeLinecap="round"/>
          <motion.g style={{ opacity: scanGlow }}>
            <line x1={bhX0} y1={bhY0} x2={bhX1} y2={bhY1}
              stroke={colors.lamp} strokeWidth="6.8" strokeLinecap="round"
              opacity={isDark ? '.78' : '.62'} filter={`url(#${glowFilterId})`}/>
            <line x1={bhX0} y1={bhY0} x2={bhX1} y2={bhY1}
              stroke={colors.activeLamp} strokeWidth="4.2" strokeLinecap="round"/>
            <line x1={bhX0} y1={bhY0} x2={bhX1} y2={bhY1}
              stroke={colors.lampCore} strokeWidth="1.5" strokeLinecap="round" opacity=".9"/>
          </motion.g>
        </motion.g>
      </g>

      {/* 2 front hoist cables retracting cleanly from the gantry hood to the bin's top corners */}
      {cableCorners.slice(2).map(([ca, cb], i) => {
        const [x0, y0] = proj(ca, cb, 150)
        const [, yBot] = proj(ca, cb, 102)
        return <HoistCable key={`cf-${i}`} x={x0} yTop={y0} yBot={yBot} lift={lift} color={colors.cable}/>
      })}

      {/* Top cantilevered gantry hood spanning over the center shaft & rear analytics body */}
      <RoundedBox aC={0} bC={26} ha={30} hb={56} c0={150} c1={176} r={9}
        top={`url(#${botTopGradId})`} left={`url(#${botLeftGradId})`} right={`url(#${botRightGradId})`}
        outline={colors.outline} strokeWidth={1.95}/>
      {/* Crisp top-front specular rim highlight on the cantilevered gantry hood */}
      <path d={`M${pt(-21, -29, 176)}L${pt(21, -29, 176)}`} fill="none"
        stroke={colors.bevelLight} strokeWidth="1.35" strokeLinecap="round" opacity={isDark ? '.45' : '.9'}/>
    </motion.g>
  </svg>
}
