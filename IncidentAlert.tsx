import { useId, useRef, useSyncExternalStore, type SVGProps } from 'react'
import { motion, useAnimationFrame, useMotionValue, useTransform, type MotionValue } from 'framer-motion'
import { useReducedMotionPreference } from './ServerTower'
import './server-tower.css'

const slope = .52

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

const light = {
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#686f79'],
  pinstripe: '#c9ced6',
  shadow: '#2b323b',
  outline: '#565d67',
  flangeTopLight: '#eef2f6',
  flangeTopShade: '#dce2ea',
  flangeStops: ['#d4dbe4', '#edf1f6', '#dce2ea', '#bfc7d3'],
  turretTopLight: '#ffffff',
  turretTopShade: '#eef2f6',
  turretStops: ['#eef2f6', '#ffffff', '#e4e8ee', '#c6ced9', '#d6dce4'],
  bevelHi: '#ffffff',
  rib: '#8a93a0',
  domeStops: ['#ffffff', '#eef2f7', '#cfd6e0'],
  fresnel: '#7b8492',
  highlight: '#ffffff'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  shadow: '#14171c',
  outline: '#a8a8a8',
  flangeTopLight: '#434953',
  flangeTopShade: '#343942',
  flangeStops: ['#2c3038', '#444a55', '#30353e', '#20242a'],
  turretTopLight: '#525964',
  turretTopShade: '#3f454f',
  turretStops: ['#3c424b', '#525965', '#353a43', '#23272e', '#2e333b'],
  bevelHi: '#6b7380',
  rib: '#8b94a2',
  domeStops: ['#626b78', '#424954', '#262b33'],
  fresnel: '#9aa3b2',
  highlight: '#d8dfe9'
}

const accents = {
  red: {
    coreDark: '#b81124',
    coreMid: '#ef233c',
    coreBright: '#ff4d63',
    glow: '#ff2a3c',
    rayIdle: '#e05363',
    rayActive: '#ff1f38'
  },
  green: {
    coreDark: '#009940',
    coreMid: '#00e65c',
    coreBright: '#39ff14',
    glow: '#00e65c',
    rayIdle: '#45c778',
    rayActive: '#39ff14'
  }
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

// 5 evenly spaced radial flash rays around the top arc of the dome
const RAY_ANGLES = [-64, -32, 0, 32, 64]

const cycleDuration = 2200

function Clock({ progress, hovering }: { progress: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 1.75 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    progress.set((progress.get() + (delta * speed.current) / cycleDuration) % 1)
  })
  return null
}

export type IncidentAlertProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  variant?: 'red' | 'green'
  paused?: boolean
}

export default function IncidentAlert({
  theme = 'system',
  variant = 'red',
  paused = false,
  style,
  ...props
}: IncidentAlertProps) {
  const uid = useId().replace(/:/g, '')
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const accent = accents[variant]
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused

  // Start at peak strobe pulse so the alert looks crisp even when paused
  const progress = useMotionValue(.26)
  const hovering = useMotionValue(0)

  // Smooth beacon strobe pulse (peaks cleanly at 0.25 & softens at 0.75)
  const pulse = useTransform(progress, p => {
    const s = 0.5 - 0.5 * Math.cos(p * Math.PI * 2)
    return s * s
  })
  const rayOpacity = useTransform(pulse, v => 0.28 + 0.72 * v)
  const rayHaloOpacity = useTransform(pulse, v => 0.22 + 0.56 * v)
  const rayTransform = useTransform(pulse, v => {
    const s = 0.90 + 0.14 * v
    return `matrix(${s.toFixed(3)}, 0, 0, ${s.toFixed(3)}, 0, 0)`
  })
  const auraOpacity = useTransform(pulse, v => 0.18 + 0.42 * v)
  const domeTintOpacity = useTransform(pulse, v => 0.04 + 0.10 * v)
  const bulbHaloOpacity = useTransform(pulse, v => 0.25 + 0.35 * v)
  const filamentOpacity = useTransform(pulse, v => 0.62 + 0.38 * v)
  const sweepX = useTransform(progress, p => {
    const x = Math.sin(p * Math.PI * 2) * 16
    return `matrix(1, 0, 0, 1, ${x.toFixed(2)}, 0)`
  })

  // Geometry constants
  const flangeRx = 128, flangeRy = 74, flangeH = 16
  const turretRx = 94, turretRy = 54, turretH = 34
  const domeRx = 70, domeRy = 40
  const yFlangeTop = -flangeH
  const yTurretTop = yFlangeTop - turretH
  const yDomeCenter = yTurretTop - 72

  const socketRx = 33, socketRy = 18, socketH = 12
  const bulbRx = 27, bulbRy = 13.5
  const yBulbBase = yTurretTop - 8
  const yBulbArch = yTurretTop - 68

  const flangeGradId = `ia-flange-${uid}`
  const flangeTopGradId = `ia-flange-top-${uid}`
  const turretGradId = `ia-turret-${uid}`
  const turretTopGradId = `ia-turret-top-${uid}`
  const socketGradId = `ia-socket-${uid}`
  const domeGradId = `ia-dome-${uid}`
  const coreGradId = `ia-core-${uid}`
  const auraGradId = `ia-aura-${uid}`
  const domeClipId = `ia-clip-${uid}`
  const bulbClipId = `ia-bulb-clip-${uid}`
  const rayGlowId = `ia-ray-glow-${uid}`

  // Vertical knurled tick angles across the front half of the turret cylinder
  const ribAngles = [-75, -55, -35, -15, 5, 25, 45, 65]

  const domePath =
    `M${-domeRx} ${yTurretTop}
     V${yTurretTop - 62}
     A${domeRx} ${domeRx} 0 0 1 ${domeRx} ${yTurretTop - 62}
     V${yTurretTop}
     A${domeRx} ${domeRy} 0 0 1 ${-domeRx} ${yTurretTop}Z`

  const bulbPath =
    `M${-bulbRx} ${yBulbBase}
     V${yBulbArch}
     A${bulbRx} ${bulbRx} 0 0 1 ${bulbRx} ${yBulbArch}
     V${yBulbBase}
     A${bulbRx} ${bulbRy} 0 0 1 ${-bulbRx} ${yBulbBase}Z`

  return <svg viewBox="0 0 660 611" fill="none" role="img"
    aria-label={`Isometric ${variant} incident alert siren beacon`}
    width="100%" style={{ display: 'block', ...style }} {...props}>
    <defs>
      <linearGradient id={flangeGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.flangeStops[0]}/>
        <stop offset="32%" stopColor={colors.flangeStops[1]}/>
        <stop offset="70%" stopColor={colors.flangeStops[2]}/>
        <stop offset="100%" stopColor={colors.flangeStops[3]}/>
      </linearGradient>
      <linearGradient id={flangeTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.flangeTopLight}/>
        <stop offset="100%" stopColor={colors.flangeTopShade}/>
      </linearGradient>
      <linearGradient id={turretGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={colors.turretStops[0]}/>
        <stop offset="26%" stopColor={colors.turretStops[1]}/>
        <stop offset="60%" stopColor={colors.turretStops[2]}/>
        <stop offset="88%" stopColor={colors.turretStops[3]}/>
        <stop offset="100%" stopColor={colors.turretStops[4]}/>
      </linearGradient>
      <linearGradient id={turretTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={colors.turretTopLight}/>
        <stop offset="100%" stopColor={colors.turretTopShade}/>
      </linearGradient>
      <linearGradient id={socketGradId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#434b57"/>
        <stop offset="32%" stopColor="#5a6372"/>
        <stop offset="68%" stopColor="#343B44"/>
        <stop offset="100%" stopColor="#232830"/>
      </linearGradient>
      <radialGradient id={domeGradId} cx="36%" cy="26%" r="74%">
        <stop offset="0%" stopColor={colors.domeStops[0]} stopOpacity=".24"/>
        <stop offset="56%" stopColor={colors.domeStops[1]} stopOpacity=".07"/>
        <stop offset="100%" stopColor={colors.domeStops[2]} stopOpacity=".28"/>
      </radialGradient>
      <radialGradient id={coreGradId} cx="38%" cy="32%" r="72%">
        <stop offset="0%" stopColor={accent.coreBright}/>
        <stop offset="48%" stopColor={accent.coreMid}/>
        <stop offset="100%" stopColor={accent.coreDark}/>
      </radialGradient>
      <radialGradient id={auraGradId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={accent.glow} stopOpacity=".75"/>
        <stop offset="55%" stopColor={accent.glow} stopOpacity=".24"/>
        <stop offset="100%" stopColor={accent.glow} stopOpacity="0"/>
      </radialGradient>
      <filter id={rayGlowId} x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="3.4"/>
      </filter>
      <clipPath id={domeClipId}>
        <path d={domePath}/>
      </clipPath>
      <clipPath id={bulbClipId}>
        <path d={bulbPath}/>
      </clipPath>
    </defs>
    {running && <Clock progress={progress} hovering={hovering}/>}
    <motion.g className="incident-alert-art" transform="translate(330 388)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded isometric base platform */}
      <BasePlate width={282} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>

      {/* Soft ground shadow beneath the flange */}
      <ellipse cx="0" cy="4" rx={flangeRx + 10} ry={flangeRy + 6} fill={colors.shadow} opacity={colors === dark ? '.24' : '.08'}/>

      {/* Wide circular lower flange */}
      <g stroke={colors.outline} strokeWidth="2" strokeLinejoin="round">
        <path fill={`url(#${flangeGradId})`}
          d={`M${-flangeRx} ${yFlangeTop}V0A${flangeRx} ${flangeRy} 0 0 0 ${flangeRx} 0V${yFlangeTop}A${flangeRx} ${flangeRy} 0 0 1 ${-flangeRx} ${yFlangeTop}Z`}/>
        <ellipse cx="0" cy={yFlangeTop} rx={flangeRx} ry={flangeRy} fill={`url(#${flangeTopGradId})`}/>
        <ellipse cx="0" cy={yFlangeTop} rx={flangeRx - 4} ry={flangeRy - 2.4} fill="none" stroke={colors.bevelHi} strokeWidth="1.2" opacity=".55"/>
      </g>

      {/* Contact shadow ring where turret meets flange */}
      <ellipse cx="0" cy={yFlangeTop + 2} rx={turretRx + 6} ry={turretRy + 4} fill={colors.shadow} opacity=".11"/>

      {/* Ribbed cylindrical turret collar */}
      <g stroke={colors.outline} strokeWidth="2" strokeLinejoin="round">
        <path fill={`url(#${turretGradId})`}
          d={`M${-turretRx} ${yTurretTop}V${yFlangeTop}A${turretRx} ${turretRy} 0 0 0 ${turretRx} ${yFlangeTop}V${yTurretTop}A${turretRx} ${turretRy} 0 0 1 ${-turretRx} ${yTurretTop}Z`}/>
        {/* Vertical knurled tick ribs around the front half */}
        {ribAngles.map(deg => {
          const rad = (deg * Math.PI) / 180
          const x = Math.sin(rad) * turretRx
          const dy = Math.cos(rad) * turretRy
          return <line key={deg} x1={x} y1={yTurretTop + dy + 7} x2={x} y2={yFlangeTop + dy - 7}
            stroke={colors.rib} strokeWidth="3.2" strokeLinecap="round"/>
        })}
        {/* Turret top face + crisp rim bevel + inner stepped glass seating ring */}
        <ellipse cx="0" cy={yTurretTop} rx={turretRx} ry={turretRy} fill={`url(#${turretTopGradId})`}/>
        <ellipse cx="0" cy={yTurretTop} rx={turretRx - 3.5} ry={turretRy - 2} fill="none" stroke={colors.bevelHi} strokeWidth="1.2" opacity=".6"/>
        <ellipse cx="0" cy={yTurretTop} rx={domeRx + 6} ry={domeRy + 4} fill={`url(#${flangeTopGradId})`} strokeWidth="1.6"/>
      </g>

      {/* Soft colored halo aura radiating from the beacon */}
      <motion.circle cx="0" cy={yDomeCenter} r="128" fill={`url(#${auraGradId})`} style={{ opacity: auraOpacity }}/>

      {/* Dark metallic lamp socket collar seated on the turret top */}
      <g stroke={colors.outline} strokeWidth="1.6" strokeLinejoin="round">
        <ellipse cx="0" cy={yTurretTop + 3} rx={socketRx + 4} ry={socketRy + 2} fill={colors.shadow} stroke="none" opacity=".16"/>
        <path fill={`url(#${socketGradId})`}
          d={`M${-socketRx} ${yTurretTop - socketH}V${yTurretTop}A${socketRx} ${socketRy} 0 0 0 ${socketRx} ${yTurretTop}V${yTurretTop - socketH}A${socketRx} ${socketRy} 0 0 1 ${-socketRx} ${yTurretTop - socketH}Z`}/>
        <ellipse cx="0" cy={yTurretTop - socketH} rx={socketRx} ry={socketRy} fill="#343B44"/>
        <ellipse cx="0" cy={yTurretTop - socketH} rx={socketRx - 3} ry={socketRy - 1.8} fill="none" stroke="#6f7987" strokeWidth="1" opacity=".55"/>
      </g>

      {/* High-contrast 3D inner glowing capsule bulb */}
      <g>
        {/* Subtle inner neon halo directly around the bulb */}
        <motion.path d={bulbPath} fill={accent.glow} filter={`url(#${rayGlowId})`}
          style={{ opacity: bulbHaloOpacity }}/>
        {/* Vivid bulb capsule body */}
        <path d={bulbPath} fill={`url(#${coreGradId})`}/>
        {/* Rotating specular sweep & bright filament core clipped strictly inside the bulb */}
        <g clipPath={`url(#${bulbClipId})`}>
          {/* Luminous vertical filament core */}
          <motion.rect x="-8" y={yBulbArch - 12} width="16" height="54" rx="8"
            fill="#ffffff" filter={`url(#${rayGlowId})`} style={{ opacity: filamentOpacity }}/>
          <motion.rect x="-4.5" y={yBulbArch - 8} width="9" height="44" rx="4.5"
            fill="#ffffff" style={{ opacity: filamentOpacity }}/>
          {/* Rotating specular reflector band strictly inside the bulb */}
          <motion.ellipse cx="0" cy={yBulbArch + 18} rx="9" ry="38" fill="#ffffff" opacity=".36"
            style={{ transform: sweepX }}/>
          {/* Crisp left-shoulder specular sheen on the bulb glass */}
          <path d={`M${-bulbRx + 6} ${yBulbArch + 24}V${yBulbArch + 2}A${bulbRx - 6} ${bulbRx - 6} 0 0 1 -6 ${yBulbArch - 19}`}
            fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" opacity=".55"/>
        </g>
        {/* Crisp bulb contour */}
        <path d={bulbPath} fill="none" stroke={accent.coreDark} strokeWidth="1.7" strokeLinejoin="round"/>
      </g>

      {/* Clear molded glass beacon dome + clipped interior tint, Fresnel rings & specular highlights */}
      <path d={domePath} fill={`url(#${domeGradId})`}/>
      <g clipPath={`url(#${domeClipId})`}>
        {/* Subtle colored glass rim tint pulsing with the strobe */}
        <motion.path d={domePath} fill={accent.glow} style={{ opacity: domeTintOpacity }}/>
        {/* 3 curved Fresnel lens rings cleanly clipped inside the dome */}
        {[yTurretTop - 6, yTurretTop - 16, yTurretTop - 26].map((y, i) => (
          <path key={i} d={`M${-domeRx} ${y}A${domeRx} ${domeRy} 0 0 0 ${domeRx} ${y}`}
            fill="none" stroke={colors.fresnel} strokeWidth="1.7" opacity=".54"/>
        ))}
        {/* Glossy curved highlight on upper-left dome */}
        <path d={`M-52 ${yTurretTop - 68}A54 54 0 0 1 -18 ${yTurretTop - 114}`}
          fill="none" stroke={colors.highlight} strokeWidth="5.2" strokeLinecap="round" opacity=".76"/>
        {/* Subtle secondary lower-right rim reflection */}
        <path d={`M50 ${yTurretTop - 56}A54 54 0 0 0 32 ${yTurretTop - 102}`}
          fill="none" stroke={colors.highlight} strokeWidth="2.4" strokeLinecap="round" opacity=".32"/>
      </g>
      {/* Crisp dome outer contour */}
      <path d={domePath} fill="none" stroke={colors.outline} strokeWidth="2.1" strokeLinejoin="round"/>

      {/* 5 radiating flash rays around the top arc of the dome */}
      <g transform={`translate(0 ${yDomeCenter})`}>
        <motion.g style={{ transform: rayTransform, opacity: rayHaloOpacity }} filter={`url(#${rayGlowId})`}>
          {RAY_ANGLES.map(deg => {
            const rad = ((deg - 90) * Math.PI) / 180
            const r0 = 86
            const r1 = 114
            return <line key={deg}
              x1={Math.cos(rad) * r0} y1={Math.sin(rad) * r0}
              x2={Math.cos(rad) * r1} y2={Math.sin(rad) * r1}
              stroke={accent.glow} strokeWidth="9" strokeLinecap="round"/>
          })}
        </motion.g>
        <motion.g style={{ transform: rayTransform, opacity: rayOpacity }}>
          {RAY_ANGLES.map(deg => {
            const rad = ((deg - 90) * Math.PI) / 180
            const r0 = 86
            const r1 = 114
            return <line key={deg}
              x1={Math.cos(rad) * r0} y1={Math.sin(rad) * r0}
              x2={Math.cos(rad) * r1} y2={Math.sin(rad) * r1}
              stroke={accent.rayActive} strokeWidth="6.4" strokeLinecap="round"/>
          })}
        </motion.g>
      </g>
    </motion.g>
  </svg>
}
