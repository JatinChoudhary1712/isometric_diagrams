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

// Isometric basis matching ServerTower.tsx & GPU.tsx:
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
  base: ['#fff', '#f5f6f8', '#e5e8ec', '#4a4e54'],
  pinstripe: '#c6cbd2',
  screw: '#dfe3e8',
  shadow: '#1e242b',
  track: '#d6dbe2',
  trackOutline: '#b9c0ca',
  trackDash: '#ffffff',
  junction: '#e4e8ee',
  outline: '#3e434a',
  towerTop: '#ffffff',
  towerInset: '#d9dde3',
  towerLeft: '#f4f6f8',
  towerRight: '#dde1e6',
  bayBg: '#e5e9ee',
  vent: '#aeb5bf',
  sideVent: '#9da5b0',
  port: '#2a2f36',
  lbTop: '#f9fafb',
  lbInset: '#d9dde3',
  lbLeft: '#f1f3f6',
  lbRight: '#dce0e6',
  lbLedFrame: '#d2d7de',
  lbLedIdle: '#bcc3cd',
  capTop: '#24292f',
  capInset: '#4d5561',
  capLeft: '#181c20',
  capRight: '#101317',
  capOutline: '#121518',
  capIcon: '#f2f4f7',
  packetTop: '#565e69',
  packetLeft: '#363c44',
  packetRight: '#20242a',
  lamp: '#00e65c',
  activeLamp: '#39ff14'
}

const dark = {
  base: ['#303030', '#282828', '#252525', '#a0a0a0'],
  pinstripe: '#606060',
  screw: '#404040',
  shadow: '#000',
  track: '#3d4249',
  trackOutline: '#565d67',
  trackDash: '#636b76',
  junction: '#333840',
  outline: '#a8a8a8',
  towerTop: '#3e3e3e',
  towerInset: '#606060',
  towerLeft: '#303030',
  towerRight: '#232323',
  bayBg: '#242424',
  vent: '#747a82',
  sideVent: '#7f858d',
  port: '#111111',
  lbTop: '#3e3e3e',
  lbInset: '#626262',
  lbLeft: '#303030',
  lbRight: '#222222',
  lbLedFrame: '#232323',
  lbLedIdle: '#5c6066',
  capTop: '#1a1d21',
  capInset: '#4f5661',
  capLeft: '#121417',
  capRight: '#0a0c0e',
  capOutline: '#9097a1',
  capIcon: '#f2f4f7',
  packetTop: '#717882',
  packetLeft: '#50565f',
  packetRight: '#32363c',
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

// Rounded isometric prism supporting rectangular footprints and an optional top inset rim.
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
    {inset && <path fill="none" stroke={inset} strokeWidth="1.2" d={buildTopLoop(3.6, 3.6, Math.max(2, r - 2.6), c1)}/>}
  </g>
}

const towerCenters = [-90, 0, 90]
const bJunction = 22
const bLbExit = -30
const bTowerFront = 62
const legDuration = 1650
const fullCycle = legDuration * towerCenters.length

// Smoothly samples a rounded corner path along (a, b) for the gliding packet.
function sampleRoute(targetA: number, p: number): Point {
  if (targetA === 0) {
    return [0, bLbExit + (bTowerFront - bLbExit) * p]
  }
  if (p < .34) {
    const k = p / .34
    return [0, bLbExit + (bJunction - bLbExit) * k]
  }
  if (p < .44) {
    // Smooth quadratic turn onto the crossbar
    const k = (p - .34) / .1
    const dir = Math.sign(targetA)
    const a = dir * 10 * (1 - (1 - k) ** 2)
    const b = bJunction - 10 * (1 - k) ** 2
    return [a, b]
  }
  if (p < .68) {
    const k = (p - .44) / .24
    const dir = Math.sign(targetA)
    return [dir * 10 + (targetA - dir * 10) * k, bJunction]
  }
  if (p < .78) {
    // Smooth quadratic turn into the tower branch
    const k = (p - .68) / .1
    const dir = Math.sign(targetA)
    const a = targetA - dir * 10 * (1 - k) ** 2
    const b = bJunction + 10 * k ** 2
    return [a, b]
  }
  const k = (p - .78) / .22
  return [targetA, bJunction + 10 + (bTowerFront - (bJunction + 10)) * k]
}

function BackendTower({ aC, index, clock, colors }: {
  aC: number, index: number, clock: MotionValue<number>, colors: Palette
}) {
  const bFront = bTowerFront
  const ha = 26
  const hb = 24
  const bC = bFront + hb
  const cTop = 132
  const [frontX, frontY] = proj(aC, bFront, cTop / 2)
  const [sideX, sideY] = proj(aC + ha, bC, cTop / 2)

  const ledOpacity = useTransform(() => {
    const t = clock.get() % fullCycle
    const leg = Math.floor(t / legDuration)
    const p = (t % legDuration) / legDuration
    if (leg !== index) return 0
    if (p < .72) return 0
    if (p < .84) return (p - .72) / .12
    return Math.max(0, 1 - (p - .84) / .16)
  })

  const pulseScale = useTransform(() => {
    const t = clock.get() % fullCycle
    const leg = Math.floor(t / legDuration)
    const p = (t % legDuration) / legDuration
    if (leg !== index || p < .78) return 0
    return .6 + ((p - .78) / .22) * 1.4
  })

  return <g>
    {/* Grounded soft contact shadow */}
    <path fill={colors.shadow} opacity=".09"
      d={boxFace(aC - ha - 2, bFront - 3, 0, aC + ha + 6, bFront - 3, 0, aC + ha + 8, bFront + hb * 2 + 3, 0, aC - ha - 2, bFront + hb * 2 + 3, 0)}/>
    <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={0} c1={cTop} r={8.5}
      top={colors.towerTop} left={colors.towerLeft} right={colors.towerRight}
      outline={colors.outline} inset={colors.towerInset} strokeWidth={1.95}/>
    {/* Front-left server face: recessed drive bay + intake port + status LEDs */}
    <g transform={`translate(${frontX} ${frontY}) matrix(1 ${slope} 0 1 0 0)`}>
      {/* Recessed hot-swap bay panel */}
      <rect x="-19" y="-48" width="38" height="68" rx="3" fill={colors.bayBg}/>
      {[-42, -26, -10, 6].map(y =>
        <g key={y}>
          <rect x="-15" y={y} width="30" height="7" rx="1.6" fill={colors.vent}/>
          <rect x="8.5" y={y + 2} width="3.8" height="3" rx="1" fill={colors.towerTop} opacity=".7"/>
        </g>
      )}
      {/* Dashed trim divider */}
      <path d="M-17 30H17" stroke={colors.vent} strokeWidth="1.2" strokeDasharray="2.2 2.4" strokeLinecap="round"/>
      {/* Bottom intake port + dual LEDs */}
      <rect x="-16" y="40" width="17" height="10" rx="2" fill={colors.port} opacity=".88"/>
      <rect x="-13" y="43" width="11" height="4" rx="1" fill={colors.sideVent} opacity=".35"/>
      {/* Arrival pulse halo */}
      <motion.circle cx="10.5" cy="45" r="5" fill="none" stroke={colors.activeLamp} strokeWidth="1.6"
        style={{ opacity: ledOpacity, scale: pulseScale, transformOrigin: '10.5px 45px' }}/>
      <circle cx="10.5" cy="45" r="3" fill={colors.vent}/>
      <motion.circle cx="10.5" cy="45" r="3.2" fill={colors.activeLamp} style={{ opacity: ledOpacity }}/>
    </g>
    {/* Right-side cooling louvers & seam line */}
    <g transform={`translate(${sideX} ${sideY}) matrix(1 ${-slope} 0 1 0 0)`} stroke={colors.sideVent} strokeLinecap="round">
      <path d="M-14-36H14M-14-27H14M-14-18H14" strokeWidth="2.1" opacity=".7"/>
      <path d="M-14-6H14" strokeWidth="1.2" strokeDasharray="2 2.6" opacity=".6"/>
      <path d="M-14 36H14M-14 43H14" strokeWidth="1.8" opacity=".45"/>
    </g>
  </g>
}

function RoutingTracks({ clock, colors }: { clock: MotionValue<number>, colors: Palette }) {
  const trunk = `M${pt(0, bLbExit, 0)}L${pt(0, bJunction, 0)}`
  const branches = towerCenters.map(a => {
    if (a === 0) return `M${pt(0, bJunction, 0)}L${pt(0, bTowerFront + 1, 0)}`
    const dir = Math.sign(a)
    return `M${pt(0, bJunction - 10, 0)}Q${pt(0, bJunction, 0)} ${pt(dir * 10, bJunction, 0)}
      L${pt(a - dir * 10, bJunction, 0)}Q${pt(a, bJunction, 0)} ${pt(a, bJunction + 10, 0)}
      L${pt(a, bTowerFront + 1, 0)}`
  })

  const [jx, jy] = proj(0, bJunction, 0)

  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {/* Base recessed tracks (wider & crisper so all 3 server routes are clearly visible) */}
    <path d={trunk} stroke={colors.trackOutline} strokeWidth="12.5"/>
    <path d={trunk} stroke={colors.track} strokeWidth="8.5"/>
    <path d={trunk} stroke={colors.lamp} strokeWidth="1.6" strokeDasharray="3 6" opacity=".45"/>
    {branches.map((d, i) => <g key={i}>
      <path d={d} stroke={colors.trackOutline} strokeWidth="12.5"/>
      <path d={d} stroke={colors.track} strokeWidth="8.5"/>
      <path d={d} stroke={colors.lamp} strokeWidth="1.5" strokeDasharray="3 6" opacity=".38"/>
    </g>)}
    {/* Junction splitter pad */}
    <ellipse cx={jx} cy={jy} rx="10.5" ry="5.6" fill={colors.junction} stroke={colors.trackOutline} strokeWidth="1.8"/>
    {/* Animated active route highlight */}
    <ActiveTrack trunk={trunk} branches={branches} jx={jx} jy={jy} clock={clock} colors={colors}/>
  </g>
}

function ActiveTrack({ trunk, branches, jx, jy, clock, colors }: {
  trunk: string, branches: string[], jx: number, jy: number, clock: MotionValue<number>, colors: Palette
}) {
  const trunkOpacity = useTransform(() => {
    const p = (clock.get() % legDuration) / legDuration
    return p < .52 ? .55 * (1 - Math.abs(p - .2) / .52) : 0
  })

  const hubOpacity = useTransform(() => {
    const p = (clock.get() % legDuration) / legDuration
    return p > .2 && p < .58 ? .78 * Math.sin((p - .2) / .38 * Math.PI) : 0
  })

  return <>
    <motion.path d={trunk} stroke={colors.lamp} strokeWidth="3.2" style={{ opacity: trunkOpacity }}/>
    {branches.map((d, i) => <BranchGlow key={i} d={d} index={i} clock={clock} color={colors.lamp}/>)}
    <motion.ellipse cx={jx} cy={jy} rx="4.5" ry="2.4" fill={colors.activeLamp} stroke="none" style={{ opacity: hubOpacity }}/>
  </>
}

function BranchGlow({ d, index, clock, color }: {
  d: string, index: number, clock: MotionValue<number>, color: string
}) {
  const opacity = useTransform(() => {
    const t = clock.get() % fullCycle
    const leg = Math.floor(t / legDuration)
    const p = (t % legDuration) / legDuration
    if (leg !== index || p < .26) return 0
    return Math.min(1, (p - .26) / .18) * Math.max(0, 1 - Math.max(0, p - .8) / .2) * .62
  })
  return <motion.path d={d} stroke={color} strokeWidth="3.2" style={{ opacity }}/>
}

function PacketCube({ clock, colors }: { clock: MotionValue<number>, colors: Palette }) {
  const transform = useTransform(() => {
    const t = clock.get() % fullCycle
    const leg = Math.floor(t / legDuration)
    const p = (t % legDuration) / legDuration
    const [a, b] = sampleRoute(towerCenters[leg], p)
    const [x, y] = proj(a, b, 0)
    return `translate(${x.toFixed(2)} ${y.toFixed(2)})`
  })

  const opacity = useTransform(() => {
    const p = (clock.get() % legDuration) / legDuration
    if (p < .06) return p / .06
    if (p > .88) return Math.max(0, (1 - p) / .12)
    return 1
  })

  const s = 8.5
  const h = 15
  return <motion.g style={{ transform, opacity }}>
    {/* Soft drop shadow */}
    <ellipse cx="0" cy="2" rx="13.5" ry="7.2" fill={colors.shadow} opacity=".18"/>
    {/* Isometric cube gliding on the routing track */}
    <g stroke={colors.outline} strokeWidth="1.25" strokeLinejoin="round">
      <path fill={colors.packetLeft} d={boxFace(-s, -s, 0, s, -s, 0, s, -s, h, -s, -s, h)}/>
      <path fill={colors.packetRight} d={boxFace(s, -s, 0, s, s, 0, s, s, h, s, -s, h)}/>
      <path fill={colors.packetTop} d={boxFace(-s, -s, h, s, -s, h, s, s, h, -s, s, h)}/>
    </g>
    {/* Bright green data indicator core on top face */}
    <path fill={colors.activeLamp} d={boxFace(-4.2, -4.2, h + .4, 4.2, -4.2, h + .4, 4.2, 4.2, h + .4, -4.2, 4.2, h + .4)}/>
    {/* Small glowing side slit on front edge */}
    <path stroke={colors.lamp} strokeWidth="1.6" strokeLinecap="round"
      d={`M${pt(-3.5, -s, h * .46)}L${pt(3.5, -s, h * .46)}`}/>
  </motion.g>
}

function LoadBalancerUnit({ clock, colors }: { clock: MotionValue<number>, colors: Palette }) {
  const aC = 0
  const bC = -64
  const ha = 44
  const hb = 32
  const cBody = 50
  const cCap = 66
  const [frontX, frontY] = proj(aC, bC - hb, cBody / 2)
  const [sideX, sideY] = proj(aC + ha, bC, cBody / 2)
  const [capX, capY] = proj(aC, bC, cCap)

  const branchPath = [
    'M0-3C0 5-14 0-14 9V14',
    'M0-16V15',
    'M0-3C0 5 14 0 14 9V14'
  ]

  return <g>
    {/* Grounded soft contact shadow */}
    <path fill={colors.shadow} opacity=".1"
      d={boxFace(aC - ha - 3, bC - hb - 3, 0, aC + ha + 6, bC - hb - 3, 0, aC + ha + 8, bC + hb + 3, 0, aC - ha - 3, bC + hb + 3, 0)}/>
    {/* Lower rounded appliance body */}
    <RoundedBox aC={aC} bC={bC} ha={ha} hb={hb} c0={0} c1={cBody} r={11}
      top={colors.lbTop} left={colors.lbLeft} right={colors.lbRight}
      outline={colors.outline} inset={colors.lbInset} strokeWidth={2}/>
    {/* Three recessed status indicator lights on front-left wall */}
    <g transform={`translate(${frontX} ${frontY}) matrix(1 ${slope} 0 1 0 0)`}>
      {[-23, 0, 23].map((x, index) => <LbLed key={index} x={x} index={index} clock={clock} colors={colors}/>)}
    </g>
    {/* Right-side cooling slots & trim line */}
    <g transform={`translate(${sideX} ${sideY}) matrix(1 ${-slope} 0 1 0 0)`} stroke={colors.sideVent} strokeLinecap="round">
      <path d="M-16-8V8M-9-8V8M-2-8V8M5-8V8M12-8V8" strokeWidth="2.1" opacity=".68"/>
      <path d="M-18 14H18" strokeWidth="1.2" strokeDasharray="2 2.4" opacity=".55"/>
    </g>
    {/* Raised dark glossy top cap with inset rim highlight */}
    <RoundedBox aC={aC} bC={bC} ha={34} hb={25} c0={cBody} c1={cCap} r={8.5}
      top={colors.capTop} left={colors.capLeft} right={colors.capRight}
      outline={colors.capOutline} inset={colors.capInset} strokeWidth={1.75}/>
    {/* Branching load-balancer symbol projected flat on the dark cap top */}
    <g transform={`translate(${capX} ${capY}) matrix(1 ${slope} 1 ${-slope} 0 0)`}
      fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* Base white branching symbol */}
      <g stroke={colors.capIcon} strokeWidth="2.8">
        <path d="M0-16V15"/>
        <path d="M0-3C0 5-14 0-14 9V14"/>
        <path d="M0-3C0 5 14 0 14 9V14"/>
        <circle cx="0" cy="-16" r="2.7" fill={colors.capIcon} stroke="none"/>
        <circle cx="-14" cy="14" r="2.7" fill={colors.capIcon} stroke="none"/>
        <circle cx="0" cy="16" r="2.7" fill={colors.capIcon} stroke="none"/>
        <circle cx="14" cy="14" r="2.7" fill={colors.capIcon} stroke="none"/>
      </g>
      {/* Active bright green route highlight on the top cap symbol */}
      {branchPath.map((d, index) => <CapBranchHighlight key={index} d={d} index={index} clock={clock} color={colors.activeLamp}/>)}
    </g>
  </g>
}

function CapBranchHighlight({ d, index, clock, color }: {
  d: string, index: number, clock: MotionValue<number>, color: string
}) {
  const opacity = useTransform(() => {
    const t = clock.get() % fullCycle
    const leg = Math.floor(t / legDuration)
    const p = (t % legDuration) / legDuration
    if (leg !== index) return 0
    return p < .5 ? .95 : Math.max(0, 1 - (p - .5) / .4)
  })
  const node = index === 0 ? [-14, 14] : index === 1 ? [0, 16] : [14, 14]
  return <>
    <motion.path d={d} stroke={color} strokeWidth="2.9" style={{ opacity }}/>
    <motion.circle cx={node[0]} cy={node[1]} r="3.1" fill={color} stroke="none" style={{ opacity }}/>
  </>
}

function LbLed({ x, index, clock, colors }: {
  x: number, index: number, clock: MotionValue<number>, colors: Palette
}) {
  const opacity = useTransform(() => {
    const leg = Math.floor((clock.get() % fullCycle) / legDuration)
    return leg === index ? 1 : 0
  })
  return <>
    <rect x={x - 7.5} y="-6" width="15" height="14" rx="2.6" fill={colors.lbLedFrame}/>
    <rect x={x - 5} y="-3.5" width="10" height="9" rx="1.8" fill={colors.lbLedIdle}/>
    <motion.rect x={x - 5} y="-3.5" width="10" height="9" rx="1.8" fill={colors.lamp} style={{ opacity }}/>
  </>
}

function Clock({ clock, hovering }: { clock: MotionValue<number>, hovering: MotionValue<number> }) {
  const speed = useRef(1)
  useAnimationFrame((_, delta) => {
    const targetSpeed = hovering.get() > 0 ? 2.15 : 1
    speed.current += (targetSpeed - speed.current) * (1 - Math.exp(-delta / 220))
    clock.set((clock.get() + delta * speed.current) % fullCycle)
  })
  return null
}

export type LoadBalancerProps = SVGProps<SVGSVGElement> & {
  theme?: 'light' | 'dark' | 'system'
  paused?: boolean
}

export default function LoadBalancer({ theme = 'system', paused = false, style, ...props }: LoadBalancerProps) {
  const prefersDark = useMedia('(prefers-color-scheme: dark)')
  const colors = (theme === 'system' ? prefersDark : theme === 'dark') ? dark : light
  const prefersReducedMotion = useReducedMotionPreference()
  const running = !prefersReducedMotion && !paused
  const clock = useMotionValue(legDuration * .46)
  const hovering = useMotionValue(0)

  return <svg viewBox="0 0 660 611" fill="none" role="img" aria-label="Isometric load balancer routing traffic across three backend server towers"
    width="100%" style={{ display: 'block', ...style }} {...props}>
    {running && <Clock clock={clock} hovering={hovering}/>}
    <motion.g className="load-balancer-art" transform="translate(330 356)"
      onHoverStart={() => hovering.set(1)}
      onHoverEnd={() => hovering.set(0)}>
      {/* Rounded base platform */}
      <BasePlate width={288} height={28} corner={26} palette={colors.base} pinstripe={colors.pinstripe}/>
      {/* Four corner mounting dimples matching GPU.tsx */}
      {([
        [-120, -120], [120, -120], [-120, 120], [120, 120]
      ] as Point[]).map(([a, b], i) => {
        const [x, y] = proj(a, b, 0)
        return <ellipse key={i} cx={x} cy={y} rx="7.6" ry="4" fill={colors.screw} stroke={colors.outline} strokeWidth="1.3" opacity=".78"/>
      })}
      {/* Etched bus tracks connecting the load balancer to all 3 towers */}
      <RoutingTracks clock={clock} colors={colors}/>
      {/* Three backend server towers */}
      {towerCenters.map((aC, index) =>
        <BackendTower key={aC} aC={aC} index={index} clock={clock} colors={colors}/>
      )}
      {/* Animated request packet gliding along the active route */}
      <PacketCube clock={clock} colors={colors}/>
      {/* Foreground load balancer appliance */}
      <LoadBalancerUnit clock={clock} colors={colors}/>
    </motion.g>
  </svg>
}
