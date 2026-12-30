import { useId, useRef, useSyncExternalStore, type SVGProps } from 'react'
import { motion, useAnimationFrame, useMotionValue, useTransform, type MotionValue } from 'framer-motion'
import './server-tower.css'

const slope = .52
const fanProjection = .55
const bladeCount = 11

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

export function useReducedMotionPreference() {
  return useMedia('(prefers-reduced-motion: reduce)')
}

const light = {
  baseTopStops: ['#ffffff', '#f5f7fa'],
  baseLeftStops: ['#f9fafb', '#eceff3'],
  baseRightStops: ['#eceff3', '#dfe3e8'],
  baseOutline: '#4f4f4f',
  mountTopStops: ['#f5f6f8', '#eaedf1'],
  mountLeftStops: ['#e9ecf0', '#dde1e7'],
  mountRightStops: ['#dde1e6', '#cfd4dc'],
  mountOutline: '#4f4f4f',
  rackTopStops: ['#ffffff', '#f3f5f8'],
  rackLeftStops: ['#fbfcfd', '#eff1f5'],
  rackRightStops: ['#ebedf1', '#dcdfe5'],
  rackOutline: '#555',
  middleTopStops: ['#353a42', '#262a30'],
  middleLeftStops: ['#2b2f36', '#1f2329'],
  middleRightStops: ['#1e2228', '#14171b'],
  middleOutline: '#505050',
  rimLight: '#ffffff',
  rimDark: '#5d6572',
  shadow: '#232830',
  pinstripe: '#bcbcbc',
  fan: {
    rimTop: '#ffffff',
    rimBot: '#eceff3',
    wellTop: '#e3e7ed',
    wellBot: '#f5f7fa',
    blade: '#ffffff',
    ink: '#555',
    hub: '#151515',
    hubRim: '#626973'
  },
  vent: '#757575',
  ventBevel: '#ffffff',
  activeVent: '#bcbcbc',
  panel: '#343434',
  lamp: '#00e65c',
  activeLamp: '#39ff14',
  lampCore: '#e6ffef'
}

const dark = {
  baseTopStops: ['#35383e', '#2b2e34'],
  baseLeftStops: ['#2c2f35', '#23262b'],
  baseRightStops: ['#26292e', '#1e2025'],
  baseOutline: '#a0a0a0',
  mountTopStops: ['#3d4148', '#32353c'],
  mountLeftStops: ['#30333a', '#26292f'],
  mountRightStops: ['#272a30', '#1e2025'],
  mountOutline: '#9a9a9a',
  rackTopStops: ['#3f434a', '#33373e'],
  rackLeftStops: ['#34383f', '#2a2d33'],
  rackRightStops: ['#2b2e34', '#212429'],
  rackOutline: '#b0b0b0',
  middleTopStops: ['#25282e', '#1a1d22'],
  middleLeftStops: ['#1a1d22', '#111317'],
  middleRightStops: ['#121418', '#0a0c0e'],
  middleOutline: '#777',
  rimLight: '#707887',
  rimDark: '#484f5c',
  shadow: '#000',
  pinstripe: '#686868',
  fan: {
    rimTop: '#4a4f58',
    rimBot: '#363a42',
    wellTop: '#1d2026',
    wellBot: '#2c3038',
    blade: '#626262',
    ink: '#bbb',
    hub: '#e5e5e5',
    hubRim: '#ffffff'
  },
  vent: '#b0b0b0',
  ventBevel: '#4e545e',
  activeVent: '#ccc',
  panel: '#d1d1d1',
  lamp: '#00ff66',
  activeLamp: '#66ff99',
  lampCore: '#eafff2'
}

type Palette = typeof light

// Split each rounded corner at its midpoint so the top and both side faces meet.
function Plate({ width, height, corner, palette, pinstripe, rimHighlight, rimOpacity = .8 }: {
  width: number, height: number, corner: number, palette: string[], pinstripe?: string,
  rimHighlight?: string, rimOpacity?: number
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

  const topLoop = `M${edge} 0${frontRight(0)}${frontLeft(0)}
    Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
    L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
    L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`

  return <g stroke={outline} strokeWidth="2.4" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={top} d={topLoop}/>
    {rimHighlight && <path transform="scale(.982)" fill="none" stroke={rimHighlight} strokeWidth="1.25"
      opacity={rimOpacity} d={topLoop}/>}
    {pinstripe && <path transform="scale(.953)" fill="none" stroke={pinstripe} strokeWidth="1.8" d={topLoop}/>}
  </g>
}

function PlateShadow({ width, corner, fill, opacity }: {
  width: number, corner: number, fill: string, opacity: number
}) {
  const edge = width - corner / 2
  const shoulder = width - corner
  const depth = width * slope
  const rise = corner * slope
  const tip = depth - rise / 2
  const crown = depth - rise
  const frontRight = `Q${edge} ${rise / 2} ${shoulder} ${rise}L${corner} ${crown}Q${corner / 2} ${tip} 0 ${tip}`
  const frontLeft = `Q${-corner / 2} ${tip} ${-corner} ${crown}L${-shoulder} ${rise}Q${-edge} ${rise / 2} ${-edge} 0`
  return <path fill={fill} opacity={opacity}
    d={`M${edge} 0${frontRight}${frontLeft}
      Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
      L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
      L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`}/>
}

const grille = Array.from({ length: 15 }, (_, index) => `M${index * 6.45} 0v11`).join('')
const sideVents = 'M45 1h42M45 6h42M45 11h42M94 1h42M94 6h42M94 11h42'
const sideLeds = [8, 15, 22]

function useIndicatorOpacity(hoverTime: MotionValue<number>, index: number) {
  return useTransform(() => {
    const hoverElapsed = hoverTime.get()
    if (hoverElapsed < 0) return 0
    const sweepElapsed = hoverElapsed % sweepDuration
    return sweepElapsed >= index * indicatorInterval ? 1 : 0
  })
}

function FaceDetails({ hoverTime, index, highlighted, colors, glowId, isDark }: {
  hoverTime: MotionValue<number>, index: number, highlighted: boolean, colors: Palette, glowId: string, isDark: boolean
}) {
  const opacity = useIndicatorOpacity(hoverTime, index)
  const ink = highlighted ? colors.activeVent : colors.vent
  const lamp = highlighted ? colors.activeLamp : colors.lamp
  return <g transform={`translate(-143 28) matrix(1 ${slope} 0 1 0 0)`}>
    <path d={grille} transform="translate(.7 .9)" stroke={colors.ventBevel} strokeWidth="1.2"
      strokeLinecap="round" opacity={highlighted ? .16 : isDark ? .28 : .7}/>
    <path d={grille} stroke={ink} strokeWidth="2.1" strokeLinecap="round"/>
    <path d="M0 17h91" stroke={ink} strokeWidth="1.25" strokeDasharray="2 2.5"/>
    <rect x="106" y="3" width="30" height="12" rx="1.4" fill={colors.panel} opacity=".28"/>
    <rect x="109" y="5" width="24" height="8" rx=".8" fill={highlighted ? colors.activeVent : colors.vent}/>
    <motion.g style={{ opacity }}>
      <rect x="107.5" y="3.5" width="27" height="11" rx="1.5" fill={lamp}
        opacity={isDark ? '.82' : '.68'} filter={`url(#${glowId})`}/>
      <rect x="109" y="5" width="24" height="8" rx=".8" fill={lamp}/>
      <rect x="112" y="6.6" width="18" height="3.2" rx=".7" fill={colors.lampCore} opacity=".78"/>
    </motion.g>
  </g>
}

function SideDetails({ hoverTime, index, highlighted, colors, glowId, isDark }: {
  hoverTime: MotionValue<number>, index: number, highlighted: boolean, colors: Palette, glowId: string, isDark: boolean
}) {
  const opacity = useIndicatorOpacity(hoverTime, index)
  const ink = highlighted ? colors.activeVent : colors.vent
  const lamp = highlighted ? colors.activeLamp : colors.lamp
  return <g transform={`translate(7 98.72) matrix(1 ${-slope} 0 1 0 0)`}>
    <rect x="0" y="3" width="30" height="12" rx="1.4" fill={colors.panel} opacity=".28"/>
    {sideLeds.map(cx => <circle key={cx} cx={cx} cy="9" r="2.1" fill={ink}/>)}
    <motion.g style={{ opacity }}>
      {sideLeds.map(cx => <g key={`lit-${cx}`}>
        <circle cx={cx} cy="9" r="3.6" fill={lamp} opacity={isDark ? '.78' : '.65'} filter={`url(#${glowId})`}/>
        <circle cx={cx} cy="9" r="2.1" fill={lamp}/>
        <circle cx={cx} cy="8.4" r=".95" fill={colors.lampCore} opacity=".85"/>
      </g>)}
    </motion.g>
    <path d={sideVents} transform="translate(0 .9)" stroke={colors.ventBevel} strokeWidth="1.2"
      strokeLinecap="round" opacity={highlighted ? .14 : isDark ? .24 : .65}/>
    <path d={sideVents} stroke={ink} strokeWidth="2.1" strokeLinecap="round"/>
    <path d="M45 17h91" stroke={ink} strokeWidth="1.25" strokeDasharray="2 2.5"/>
  </g>
}

function Fan({ angle, colors, rimGradId, wellGradId }: {
  angle: MotionValue<number>, colors: Palette['fan'], rimGradId: string, wellGradId: string
}) {
  const spin = useTransform(angle, degrees => `rotate(${degrees}deg)`)
  return <g transform={`translate(0 -1) scale(1 ${fanProjection})`} stroke={colors.ink} strokeWidth="1.85">
    <circle r="98" cy="7" fill={`url(#${wellGradId})`} strokeWidth="2.7"/>
    <circle r="98" fill={`url(#${rimGradId})`} strokeWidth="2.7"/>
    <circle r="93.5" fill="none" stroke={colors.rimTop} strokeWidth="1.15" opacity=".75"/>
    <circle r="88" fill={`url(#${wellGradId})`} strokeWidth="2.15"/>
    {/* Rotate on the circular plane before the parent applies the isometric projection. */}
    <motion.g style={{ transform: spin, originX: .5, originY: .5 }} fill={colors.blade} strokeWidth="1.35">
      <circle r="87" opacity="0"/>
      {Array.from({ length: bladeCount }, (_, index) =>
        <path key={index} transform={`rotate(${index * 360 / bladeCount})`}
          d="M19-5C37-12 49-44 70-44C84-44 87-29 79-17C67-3 39 8 19 6Z"/>
      )}
    </motion.g>
    <circle r="21" fill={colors.hub} strokeWidth="2.4"/>
    <circle r="15.5" fill="none" stroke={colors.hubRim} strokeWidth="1.1" opacity=".55"/>
    <circle r="4.5" fill={colors.hubRim} stroke="none" opacity=".45"/>
  </g>
}

function Clock({ hoverTime, angle }: {
  hoverTime: MotionValue<number>, angle: MotionValue<number>
}) {
  const fanSpeed = useRef(.35)
  useAnimationFrame((_, delta) => {
    const hoverElapsed = hoverTime.get()
    const hovering = hoverElapsed >= 0
    const fanCycle = 3200
    const fanProgress = hovering ? (hoverElapsed % fanCycle) / fanCycle : 0
    const acceleration = Math.sin(Math.PI * fanProgress) ** 2
    const targetSpeed = .35 + .4 * acceleration
    fanSpeed.current += (targetSpeed - fanSpeed.current) * (1 - Math.exp(-delta / 260))
    angle.set((angle.get() + fanSpeed.current * delta) % 360)
    if (hovering) hoverTime.set(hoverElapsed + delta)
  })
  return null
}

export type ServerTowerProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

// Start with the bottom module so each higher module covers the joint behind it.
const rackPositions = [343, 295, 247, 199, 151]
const indicatorInterval = 185
const sweepDuration = rackPositions.length * indicatorInterval + 300

export default function ServerTower({ theme = 'system', paused = false, style, ...props }: ServerTowerProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const isDark = colors === dark
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused
  const hoverTime = useMotionValue(-1)
  const angle = useMotionValue(0)

  const baseTopId = `st-base-top-${uid}`
  const baseLeftId = `st-base-left-${uid}`
  const baseRightId = `st-base-right-${uid}`
  const mountTopId = `st-mount-top-${uid}`
  const mountLeftId = `st-mount-left-${uid}`
  const mountRightId = `st-mount-right-${uid}`
  const rackTopId = `st-rack-top-${uid}`
  const rackLeftId = `st-rack-left-${uid}`
  const rackRightId = `st-rack-right-${uid}`
  const midTopId = `st-mid-top-${uid}`
  const midLeftId = `st-mid-left-${uid}`
  const midRightId = `st-mid-right-${uid}`
  const fanRimId = `st-fan-rim-${uid}`
  const fanWellId = `st-fan-well-${uid}`
  const glowId = `st-glow-${uid}`

  const basePalette = [`url(#${baseTopId})`, `url(#${baseLeftId})`, `url(#${baseRightId})`, colors.baseOutline]
  const mountPalette = [`url(#${mountTopId})`, `url(#${mountLeftId})`, `url(#${mountRightId})`, colors.mountOutline]
  const rackPalette = [`url(#${rackTopId})`, `url(#${rackLeftId})`, `url(#${rackRightId})`, colors.rackOutline]
  const middlePalette = [`url(#${midTopId})`, `url(#${midLeftId})`, `url(#${midRightId})`, colors.middleOutline]

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric server tower with cooling fan"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={baseTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.baseTopStops[0]}/>
        <stop offset="100%" stopColor={colors.baseTopStops[1]}/>
      </linearGradient>
      <linearGradient id={baseLeftId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.baseLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={baseRightId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.baseRightStops[0]}/>
        <stop offset="100%" stopColor={colors.baseRightStops[1]}/>
      </linearGradient>
      <linearGradient id={mountTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.mountTopStops[0]}/>
        <stop offset="100%" stopColor={colors.mountTopStops[1]}/>
      </linearGradient>
      <linearGradient id={mountLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.mountLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.mountLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={mountRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.mountRightStops[0]}/>
        <stop offset="100%" stopColor={colors.mountRightStops[1]}/>
      </linearGradient>
      <linearGradient id={rackTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.rackTopStops[0]}/>
        <stop offset="100%" stopColor={colors.rackTopStops[1]}/>
      </linearGradient>
      <linearGradient id={rackLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.rackLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.rackLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={rackRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.rackRightStops[0]}/>
        <stop offset="100%" stopColor={colors.rackRightStops[1]}/>
      </linearGradient>
      <linearGradient id={midTopId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.middleTopStops[0]}/>
        <stop offset="100%" stopColor={colors.middleTopStops[1]}/>
      </linearGradient>
      <linearGradient id={midLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.middleLeftStops[0]}/>
        <stop offset="100%" stopColor={colors.middleLeftStops[1]}/>
      </linearGradient>
      <linearGradient id={midRightId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.middleRightStops[0]}/>
        <stop offset="100%" stopColor={colors.middleRightStops[1]}/>
      </linearGradient>
      <linearGradient id={fanRimId} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={colors.fan.rimTop}/>
        <stop offset="100%" stopColor={colors.fan.rimBot}/>
      </linearGradient>
      <linearGradient id={fanWellId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={colors.fan.wellTop}/>
        <stop offset="100%" stopColor={colors.fan.wellBot}/>
      </linearGradient>
      <filter id={glowId} x="-80%" y="-120%" width="260%" height="340%">
        <feGaussianBlur stdDeviation="3.4"/>
      </filter>
    </defs>
    {running && <Clock hoverTime={hoverTime} angle={angle}/>}
    <motion.g className="server-tower-art"
      onHoverStart={() => { if (running) hoverTime.set(0) }}
      onHoverEnd={() => hoverTime.set(-1)}>
      <g transform="translate(328 412)">
        <Plate width={313} height={27} corner={28} palette={basePalette} pinstripe={colors.pinstripe}
          rimHighlight={colors.rimLight} rimOpacity={isDark ? .42 : .85}/>
        {/* Multi-layered soft contact shadow beneath the tower mount on BasePlate */}
        <g transform="translate(0 4)">
          <PlateShadow width={196} corner={14} fill={colors.shadow} opacity={isDark ? .24 : .065}/>
        </g>
        <g transform="translate(0 1)">
          <PlateShadow width={183} corner={11} fill={colors.shadow} opacity={isDark ? .34 : .11}/>
        </g>
      </g>
      <g transform="translate(328 393)">
        <Plate width={178} height={20} corner={10} palette={mountPalette}
          rimHighlight={colors.rimLight} rimOpacity={isDark ? .35 : .7}/>
      </g>
      {rackPositions.map((y, index) => {
        const highlighted = index === 2
        const palette = highlighted ? middlePalette : rackPalette
        return <g key={y} transform={`translate(328 ${y})`}>
          {index > 0 && <g transform="translate(0 41)">
            <Plate width={160} height={9} corner={8} palette={highlighted ? middlePalette : mountPalette}/>
          </g>}
          <Plate width={163} height={index === 0 ? 48 : 42} corner={8} palette={palette}
            rimHighlight={highlighted ? colors.rimDark : colors.rimLight}
            rimOpacity={highlighted ? (isDark ? .4 : .55) : (isDark ? .42 : .85)}/>
          <FaceDetails hoverTime={hoverTime} index={index} highlighted={highlighted} colors={colors} glowId={glowId} isDark={isDark}/>
          <SideDetails hoverTime={hoverTime} index={index} highlighted={highlighted} colors={colors} glowId={glowId} isDark={isDark}/>
        </g>
      })}
      <g transform="translate(328 134)">
        <Plate width={178} height={18} corner={10} palette={rackPalette}
          rimHighlight={colors.rimLight} rimOpacity={isDark ? .45 : .9}/>
        <Fan angle={angle} colors={colors.fan} rimGradId={fanRimId} wellGradId={fanWellId}/>
      </g>
    </motion.g>
  </svg>
}
