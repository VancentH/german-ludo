/** Resting orientation for each face, matching the original cube. */
export const REST: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(-90deg) rotateY(0deg)',
  3: 'rotateY(-90deg)',
  4: 'rotateY(90deg)',
  5: 'rotateX(90deg)',
  6: 'rotateY(180deg)',
}

const FACE_ANGLES: Record<number, { rx: number; ry: number }> = {
  1: { rx: 0, ry: 0 },
  2: { rx: -90, ry: 0 },
  3: { rx: 0, ry: -90 },
  4: { rx: 0, ry: 90 },
  5: { rx: 90, ry: 0 },
  6: { rx: 0, ry: 180 },
}

function mod360(deg: number): number {
  return ((deg % 360) + 360) % 360
}

/** Face that points at the viewer after the resting rotateX/rotateY. */
export function visibleFace(rx: number, ry: number): number {
  const x = mod360(rx)
  const y = mod360(ry)
  for (const face of [1, 2, 3, 4, 5, 6]) {
    const base = FACE_ANGLES[face]
    if (mod360(base.rx) === x && mod360(base.ry) === y) return face
  }
  throw new Error(`no die face for rx=${rx} ry=${ry}`)
}

export function restAngles(face: number): { rx: number; ry: number } {
  const angles = FACE_ANGLES[face]
  if (!angles) throw new Error(`die face ${face} is out of range`)
  return angles
}
