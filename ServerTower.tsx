import { useRef, useSyncExternalStore, type SVGProps } from 'react'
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
  base: ['#fff', '#f6f6f6', '#e7e7e7', '#4f4f4f'],
  mount: ['#f1f1f1', '#e4e4e4', '#d9d9d9', '#4f4f4f'],
  rack: ['#fff', '#f9f9f9', '#e7e7e7', '#555'],
  middle: ['#282828', '#242424', '#161616', '#505050'],
  pinstripe: '#bcbcbc',
  fan: { rim: '#fff', well: '#f0f0f0', blade: '#fff', ink: '#555', hub: '#151515' },
  vent: '#757575', activeVent: '#bcbcbc', panel: '#343434', lamp: '#00e65c', activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  mount: ['#373737', '#2b2b2b', '#242424', '#9a9a9a'],
  rack: ['#373737', '#303030', '#292929', '#b0b0b0'],
  middle: ['#202020', '#151515', '#0d0d0d', '#777'],
  pinstripe: '#686868',
  fan: { rim: '#404040', well: '#252525', blade: '#626262', ink: '#bbb', hub: '#e5e5e5' },
  vent: '#b0b0b0', activeVent: '#ccc', panel: '#d1d1d1', lamp: '#00ff66', activeLamp: '#66ff99'
}

type Palette = typeof light

// Split each rounded corner at its midpoint so the top and both side faces meet.
function Plate({ width, height, corner, palette, pinstripe }: {
  width: number, height: number, corner: number, palette: string[], pinstripe?: string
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

  return <g stroke={outline} strokeWidth="2.4" strokeLinejoin="round">
    <path fill={left} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0Z`}/>
    <path fill={right} stroke="none" d={`M${edge} 0V${height}${frontRight(height)}V0Z`}/>
    <path d={`M${edge} 0V${height}${frontRight(height)}${frontLeft(height)}V0`} fill="none"/>
    <path fill={top} d={`M${edge} 0${frontRight(0)}${frontLeft(0)}
      Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
      L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
      L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`}/>
    {pinstripe && <path transform="scale(.953)" stroke={pinstripe} strokeWidth="1.8"
      d={`M${edge} 0${frontRight(0)}${frontLeft(0)}
        Q${-edge} ${-rise / 2} ${-shoulder} ${-rise}
        L${-corner} ${-crown}Q0 ${-depth} ${corner} ${-crown}
        L${shoulder} ${-rise}Q${edge} ${-rise / 2} ${edge} 0Z`}/>}
  </g>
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

function FaceDetails({ hoverTime, index, highlighted, colors }: {
  hoverTime: MotionValue<number>, index: number, highlighted: boolean, colors: Palette
}) {
  const opacity = useIndicatorOpacity(hoverTime, index)
  const ink = highlighted ? colors.activeVent : colors.vent
  const lamp = highlighted ? colors.activeLamp : colors.lamp
  return <g transform={`translate(-143 28) matrix(1 ${slope} 0 1 0 0)`}>
    <path d={grille} stroke={ink} strokeWidth="2.1" strokeLinecap="round"/>
    <path d="M0 17h91" stroke={ink} strokeWidth="1.25" strokeDasharray="2 2.5"/>
    <rect x="106" y="3" width="30" height="12" rx="1" fill={colors.panel} opacity=".26"/>
    <rect x="109" y="5" width="24" height="8" rx=".6" fill={highlighted ? colors.activeVent : colors.vent}/>
    <motion.rect x="109" y="5" width="24" height="8" rx=".6" fill={lamp} style={{ opacity }}/>
  </g>
}

function SideDetails({ hoverTime, index, highlighted, colors }: {
  hoverTime: MotionValue<number>, index: number, highlighted: boolean, colors: Palette
}) {
  const opacity = useIndicatorOpacity(hoverTime, index)
  const ink = highlighted ? colors.activeVent : colors.vent
  const lamp = highlighted ? colors.activeLamp : colors.lamp
  return <g transform={`translate(7 98.72) matrix(1 ${-slope} 0 1 0 0)`}>
    <rect x="0" y="3" width="30" height="12" rx="1" fill={colors.panel} opacity=".26"/>
    {sideLeds.map(cx => <circle key={cx} cx={cx} cy="9" r="2.1" fill={ink}/>)}
    {sideLeds.map(cx => <motion.circle key={`lit-${cx}`} cx={cx} cy="9" r="2.1" fill={lamp} style={{ opacity }}/>)}
    <path d={sideVents} stroke={ink} strokeWidth="2.1" strokeLinecap="round"/>
    <path d="M45 17h91" stroke={ink} strokeWidth="1.25" strokeDasharray="2 2.5"/>
  </g>
}

function Fan({ angle, colors }: { angle: MotionValue<number>, colors: Palette['fan'] }) {
  const spin = useTransform(angle, degrees => `rotate(${degrees}deg)`)
  return <g transform={`translate(0 -1) scale(1 ${fanProjection})`} stroke={colors.ink} strokeWidth="1.85">
    <circle r="98" cy="7" fill={colors.well} strokeWidth="2.7"/>
    <circle r="98" fill={colors.rim} strokeWidth="2.7"/>
    <circle r="88" fill={colors.well} strokeWidth="2.15"/>
    {/* Rotate on the circular plane before the parent applies the isometric projection. */}
    <motion.g style={{ transform: spin, originX: .5, originY: .5 }} fill={colors.blade} strokeWidth="1.35">
      <circle r="87" opacity="0"/>
      {Array.from({ length: bladeCount }, (_, index) =>
        <path key={index} transform={`rotate(${index * 360 / bladeCount})`}
          d="M19-5C37-12 49-44 70-44C84-44 87-29 79-17C67-3 39 8 19 6Z"/>
      )}
    </motion.g>
    <circle r="21" fill={colors.hub} strokeWidth="2.4"/>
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
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused
  const hoverTime = useMotionValue(-1)
  const angle = useMotionValue(0)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric server tower with cooling fan"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock hoverTime={hoverTime} angle={angle}/>}
    <motion.g className="server-tower-art"
      onHoverStart={() => { if (running) hoverTime.set(0) }}
      onHoverEnd={() => hoverTime.set(-1)}>
      <g transform="translate(328 412)">
        <Plate width={313} height={27} corner={28} palette={colors.base} pinstripe={colors.pinstripe}/>
      </g>
      <g transform="translate(328 393)">
        <Plate width={178} height={20} corner={10} palette={colors.mount}/>
      </g>
      {rackPositions.map((y, index) => {
        const highlighted = index === 2
        const palette = highlighted ? colors.middle : colors.rack
        return <g key={y} transform={`translate(328 ${y})`}>
          {index > 0 && <g transform="translate(0 41)">
            <Plate width={160} height={9} corner={8} palette={highlighted ? colors.middle : colors.mount}/>
          </g>}
          <Plate width={163} height={index === 0 ? 48 : 42} corner={8} palette={palette}/>
          <FaceDetails hoverTime={hoverTime} index={index} highlighted={highlighted} colors={colors}/>
          <SideDetails hoverTime={hoverTime} index={index} highlighted={highlighted} colors={colors}/>
        </g>
      })}
      <g transform="translate(328 134)">
        <Plate width={178} height={18} corner={10} palette={colors.rack}/>
        <Fan angle={angle} colors={colors.fan}/>
      </g>
    </motion.g>
  </svg>
}
