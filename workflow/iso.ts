// Shared isometric coordinate system matching all 26 diagram components (slope = 0.52)
export const ISO_SLOPE = 0.52

// Scaled tile dimensions for clean 150–200px blueprint grid spacing
export const TILE_W = 190
export const TILE_H = (TILE_W * 611) / 660 // ~175.9px

// Consistent 172px isometric step (~194px center-to-center diagonal spacing)
export const GRID_STEP_X = 172
export const GRID_STEP_Y = GRID_STEP_X * ISO_SLOPE // 89.44px

export type Point = [number, number]

/**
 * Isometric ports on the 4 edges of a node's BasePlate:
 * - 'east'  (+a): front-right edge
 * - 'west'  (-a): back-left edge
 * - 'north' (+b): back-right edge
 * - 'south' (-b): front-left edge
 */
export type PortSide = 'north' | 'south' | 'east' | 'west'

/**
 * Converts isometric grid coordinates (gx, gy) into canvas (x, y) coordinates.
 * - +gx moves down-right (+a axis)
 * - +gy moves up-right (+b axis)
 */
export function gridToScreen(gx: number, gy: number): Point {
  return [
    (gx + gy) * GRID_STEP_X,
    (gx - gy) * GRID_STEP_Y
  ]
}

/**
 * Returns the screen-space anchor point on the perimeter of a node's BasePlate.
 */
export function getPortPoint(gx: number, gy: number, port: PortSide, scale = 1): Point {
  const [cx, cy] = gridToScreen(gx, gy)
  const dx = 44 * scale
  const dy = dx * ISO_SLOPE
  switch (port) {
    case 'east':  return [cx + dx, cy + dy] // +a (front-right)
    case 'west':  return [cx - dx, cy - dy] // -a (back-left)
    case 'north': return [cx + dx, cy - dy] // +b (back-right)
    case 'south': return [cx - dx, cy + dy] // -b (front-left)
  }
}

/**
 * Picks clean facing ports between two nodes.
 */
export function autoSelectPorts(
  from: { gx: number; gy: number },
  to: { gx: number; gy: number }
): { fromPort: PortSide; toPort: PortSide } {
  const dgx = to.gx - from.gx
  const dgy = to.gy - from.gy
  if (Math.abs(dgx) >= Math.abs(dgy)) {
    return dgx >= 0
      ? { fromPort: 'east', toPort: 'west' }
      : { fromPort: 'west', toPort: 'east' }
  }
  return dgy >= 0
    ? { fromPort: 'north', toPort: 'south' }
    : { fromPort: 'south', toPort: 'north' }
}

/**
 * Builds a clean rounded isometric SVG path (14px corner radius) between two nodes,
 * optionally routing through an explicit isometric aisle waypoint (viaGx, viaGy)
 * so inter-zone connectors never cross over illustrations or labels.
 */
export function buildIsoConnectorPath(
  from: { gx: number; gy: number; scale?: number },
  to: { gx: number; gy: number; scale?: number },
  fromPort?: PortSide,
  toPort?: PortSide,
  via?: { gx: number; gy: number }[]
): { d: string; labelPos: Point; endAngle: number; endPoint: Point } {
  const auto = autoSelectPorts(from, to)
  const pFrom = fromPort ?? auto.fromPort
  const pTo = toPort ?? auto.toPort

  const start = getPortPoint(from.gx, from.gy, pFrom, from.scale ?? 1)
  const end = getPortPoint(to.gx, to.gy, pTo, to.scale ?? 1)

  const points: Point[] = [start]

  if (via && via.length > 0) {
    via.forEach(wp => points.push(gridToScreen(wp.gx, wp.gy)))
  } else {
    const sameA = Math.abs(from.gx - to.gx) < 0.01
    const sameB = Math.abs(from.gy - to.gy) < 0.01
    if (!sameA && !sameB) {
      const goAlongAFirst = pFrom === 'east' || pFrom === 'west'
      const cornerGrid = goAlongAFirst
        ? { gx: to.gx, gy: from.gy }
        : { gx: from.gx, gy: to.gy }
      points.push(gridToScreen(cornerGrid.gx, cornerGrid.gy))
    }
  }

  points.push(end)

  // Build SVG path with smooth 14px rounded corners at every bend
  const cornerRadius = 14
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`

  if (points.length === 2) {
    d += `L${points[1][0].toFixed(1)} ${points[1][1].toFixed(1)}`
  } else {
    for (let i = 1; i < points.length - 1; i++) {
      const [x0, y0] = points[i - 1]
      const [xc, yc] = points[i]
      const [x1, y1] = points[i + 1]
      const len1 = Math.hypot(xc - x0, yc - y0) || 1
      const len2 = Math.hypot(x1 - xc, y1 - yc) || 1
      const cr = Math.min(cornerRadius, len1 * 0.42, len2 * 0.42)

      const bx = xc - ((xc - x0) / len1) * cr
      const by = yc - ((yc - y0) / len1) * cr
      const ax = xc + ((x1 - xc) / len2) * cr
      const ay = yc + ((y1 - yc) / len2) * cr

      d += `L${bx.toFixed(1)} ${by.toFixed(1)}Q${xc.toFixed(1)} ${yc.toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}`
    }
    const last = points[points.length - 1]
    d += `L${last[0].toFixed(1)} ${last[1].toFixed(1)}`
  }

  // Place label at the middle segment's midpoint
  const midIdx = Math.floor((points.length - 1) / 2)
  const pA = points[midIdx]
  const pB = points[midIdx + 1]
  const labelPos: Point = [(pA[0] + pB[0]) / 2, (pA[1] + pB[1]) / 2 - 10]

  const prev = points[points.length - 2]
  const last = points[points.length - 1]
  const endAngle = (Math.atan2(last[1] - prev[1], last[0] - prev[0]) * 180) / Math.PI

  return { d, labelPos, endAngle, endPoint: last }
}

/**
 * Builds an isometric rounded parallelogram path for an architectural Zone boundary.
 */
export function buildIsoZonePath(
  gx0: number,
  gy0: number,
  gx1: number,
  gy1: number,
  pad = 0.46,
  radius = 18
): { d: string; titlePos: Point } {
  const a0 = gx0 - pad
  const a1 = gx1 + pad
  const b0 = gy0 - pad
  const b1 = gy1 + pad

  const corners: Point[] = [
    gridToScreen(a0, b1), // top (back-most)
    gridToScreen(a1, b1), // right
    gridToScreen(a1, b0), // bottom (front-most)
    gridToScreen(a0, b0)  // left
  ]

  let d = ''
  for (let i = 0; i < 4; i++) {
    const prev = corners[(i + 3) % 4]
    const curr = corners[i]
    const next = corners[(i + 1) % 4]
    const len1 = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]) || 1
    const len2 = Math.hypot(next[0] - curr[0], next[1] - curr[1]) || 1
    const cr = Math.min(radius, len1 * 0.2, len2 * 0.2)

    const bx = curr[0] - ((curr[0] - prev[0]) / len1) * cr
    const by = curr[1] - ((curr[1] - prev[1]) / len1) * cr
    const ax = curr[0] + ((next[0] - curr[0]) / len2) * cr
    const ay = curr[1] + ((next[1] - curr[1]) / len2) * cr

    d += i === 0
      ? `M${bx.toFixed(1)} ${by.toFixed(1)}Q${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}`
      : `L${bx.toFixed(1)} ${by.toFixed(1)}Q${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}`
  }
  d += 'Z'

  // Anchor zone title cleanly at the top (back-most) corner of the zone boundary
  const titlePos: Point = [corners[0][0], corners[0][1] - 12]
  return { d, titlePos }
}
