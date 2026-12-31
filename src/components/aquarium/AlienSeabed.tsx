import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export const SEABED_BOTTOM_Y = -2.0275
export const SEABED_MAX_CREST_Y = SEABED_BOTTOM_Y + 0.55
const WATER_LEVEL_Y = SEABED_BOTTOM_Y + 0.215

const innerWidth = 7.93
const innerDepth = 4.08

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function fractalRockHeight(x: number, z: number) {
  const broad = Math.sin(x * 0.72 + z * 0.31) * 0.075
  const medium = Math.sin(x * 1.84 - z * 1.27 + 1.4) * 0.052
  const ridgeA = (1 - Math.abs(Math.sin(x * 2.35 + z * 0.83))) * 0.118
  const ridgeB = (1 - Math.abs(Math.sin(x * 4.2 - z * 3.05 + 0.7))) * 0.052
  const fine = Math.sin((x + z) * 5.1) * 0.018 + Math.sin(x * 8.7 - z * 6.2) * 0.011
  const crack = Math.max(0, Math.sin(x * 3.4 + z * 5.8) - 0.86) * 0.14
  return broad + medium + ridgeA + ridgeB + fine - crack
}

const SEABED_ANCHOR_POSITIONS = [
  [-2.85, -1.25],
  [2.85, -1.25],
  [-2.85, 1.25],
  [2.85, 1.25],
] as const

function getChannelCenter(z: number) {
  return Math.sin(z * 1.18) * 0.62 + Math.sin(z * 2.08 + 0.85) * 0.19
}

function getChannelHalfWidth(z: number) {
  return 0.34 + Math.sin(z * 1.9 + 0.4) * 0.14 + Math.cos(z * 3.7) * 0.08
}

function getRawSeabedHeight(x: number, z: number) {
  const channelDistance = Math.abs(x - getChannelCenter(z))
  const bankNoise = Math.sin(x * 5.7 + z * 4.3) * 0.035
    + Math.sin(x * 10.8 - z * 7.1) * 0.018
    + Math.cos(z * 11.3 + x * 3.1) * 0.012
  const channelHalfWidth = getChannelHalfWidth(z) + bankNoise
  const channelMask = 1 - smoothstep(channelHalfWidth * 0.72, channelHalfWidth + 0.14, channelDistance)
  const edgeSide = smoothstep(0.45, 0.95, Math.abs(x) / (innerWidth * 0.5))
  const corner = smoothstep(0.18, 0.88, Math.abs(z) / (innerDepth * 0.5))
  const ridges = edgeSide * (0.18 + corner * 0.10) + (1 - edgeSide) * corner * 0.025
  const rock = fractalRockHeight(x, z) * 0.72
  const height = SEABED_BOTTOM_Y + 0.36 + ridges + rock - channelMask * 0.48

  return THREE.MathUtils.clamp(height, SEABED_BOTTOM_Y + 0.10, SEABED_MAX_CREST_Y)
}

export function getSeabedHeightAt(x: number, z: number): number {
  const rawHeight = getRawSeabedHeight(x, z)
  let height = rawHeight

  for (const [anchorX, anchorZ] of SEABED_ANCHOR_POSITIONS) {
    const distance = Math.hypot(x - anchorX, z - anchorZ)
    if (distance >= 0.65) continue

    const targetHeight = getRawSeabedHeight(anchorX, anchorZ)
    const blend = 1 - smoothstep(0.18, 0.65, distance)
    height = THREE.MathUtils.lerp(height, targetHeight, blend)
  }

  return THREE.MathUtils.clamp(height, SEABED_BOTTOM_Y + 0.10, SEABED_MAX_CREST_Y)
}

export const getSeabedHeight = getSeabedHeightAt

export const SEABED_PROP_ANCHORS = [
  {
    x: SEABED_ANCHOR_POSITIONS[0][0],
    y: getSeabedHeightAt(SEABED_ANCHOR_POSITIONS[0][0], SEABED_ANCHOR_POSITIONS[0][1]),
    z: SEABED_ANCHOR_POSITIONS[0][1],
  },
  {
    x: SEABED_ANCHOR_POSITIONS[1][0],
    y: getSeabedHeightAt(SEABED_ANCHOR_POSITIONS[1][0], SEABED_ANCHOR_POSITIONS[1][1]),
    z: SEABED_ANCHOR_POSITIONS[1][1],
  },
  {
    x: SEABED_ANCHOR_POSITIONS[2][0],
    y: getSeabedHeightAt(SEABED_ANCHOR_POSITIONS[2][0], SEABED_ANCHOR_POSITIONS[2][1]),
    z: SEABED_ANCHOR_POSITIONS[2][1],
  },
  {
    x: SEABED_ANCHOR_POSITIONS[3][0],
    y: getSeabedHeightAt(SEABED_ANCHOR_POSITIONS[3][0], SEABED_ANCHOR_POSITIONS[3][1]),
    z: SEABED_ANCHOR_POSITIONS[3][1],
  },
] as const

function createLowerBlockGeometry() {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const segments = 96
  const halfWidth = innerWidth * 0.5
  const halfDepth = innerDepth * 0.5

  const addSide = (edge: 'left' | 'right' | 'back' | 'front') => {
    for (let i = 0; i < segments; i++) {
      const u0 = i / segments
      const u1 = (i + 1) / segments
      let x0 = 0
      let z0 = 0
      let x1 = 0
      let z1 = 0
      if (edge === 'left' || edge === 'right') {
        x0 = x1 = edge === 'left' ? -halfWidth : halfWidth
        z0 = THREE.MathUtils.lerp(-halfDepth, halfDepth, u0)
        z1 = THREE.MathUtils.lerp(-halfDepth, halfDepth, u1)
      } else {
        z0 = z1 = edge === 'back' ? -halfDepth : halfDepth
        x0 = THREE.MathUtils.lerp(-halfWidth, halfWidth, u0)
        x1 = THREE.MathUtils.lerp(-halfWidth, halfWidth, u1)
      }

      const top0 = getSeabedHeightAt(x0, z0)
      const top1 = getSeabedHeightAt(x1, z1)
      const baseIndex = positions.length / 3
      const vertical0 = THREE.MathUtils.clamp((top0 - SEABED_BOTTOM_Y) / innerDepth, 0, 1)
      const vertical1 = THREE.MathUtils.clamp((top1 - SEABED_BOTTOM_Y) / innerDepth, 0, 1)
      positions.push(x0, top0, z0, x0, SEABED_BOTTOM_Y, z0, x1, top1, z1, x1, SEABED_BOTTOM_Y, z1)
      uvs.push(
        u0, vertical0,
        u0, 0,
        u1, vertical1,
        u1, 0,
      )
      indices.push(baseIndex, baseIndex + 1, baseIndex + 2, baseIndex + 2, baseIndex + 1, baseIndex + 3)
    }
  }

  addSide('left')
  addSide('right')
  addSide('back')
  addSide('front')

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('uv2', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  return geometry
}

function createFloraRootGeometry() {
  const geometry = new THREE.SphereGeometry(1, 24, 16)
  const position = geometry.attributes.position
  const colors: number[] = []

  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index)
    const y = position.getY(index)
    const z = position.getZ(index)
    const noise = Math.sin(x * 5.1 + z * 3.4) * 0.018
      + Math.sin(y * 6.7 - x * 2.8) * 0.012

    position.setXYZ(
      index,
      x * (0.29 + noise),
      y * 0.13 - 0.07 + noise * 0.35,
      z * (0.27 + noise),
    )

    const moss = THREE.MathUtils.clamp(0.42 + Math.sin(x * 8 + z * 5) * 0.16, 0.18, 0.68)
    colors.push(
      THREE.MathUtils.lerp(0.16, 0.075, moss),
      THREE.MathUtils.lerp(0.085, 0.12, moss),
      THREE.MathUtils.lerp(0.055, 0.065, moss),
    )
  }

  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

function createFloraFrondsGeometry() {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const ringSegments = 8
  const heightSegments = 10
  const tiers = [
    { count: 16, startRadius: 0.075, radialLength: 0.49, height: 0.235, arch: 0.025 },
    { count: 12, startRadius: 0.052, radialLength: 0.37, height: 0.43, arch: 0.045 },
    { count: 8, startRadius: 0.024, radialLength: 0.19, height: 0.4, arch: 0.035 },
  ]
  const rootColor = new THREE.Color(0.14, 0.08, 0.08)
  const tipColor = new THREE.Color(1, 0.96, 0.88)
  let tentacle = 0

  for (const [tierIndex, tier] of tiers.entries()) {
    for (let index = 0; index < tier.count; index++, tentacle++) {
      const seed = tentacle * 17 + tierIndex * 31
      const angle = (index / tier.count) * Math.PI * 2
        + tierIndex * Math.PI / tier.count
        + (pseudoRandom(seed + 1) - 0.5) * 0.18
      const lengthVariation = 0.88 + pseudoRandom(seed + 2) * 0.24
      const heightVariation = 0.86 + pseudoRandom(seed + 3) * 0.28
      const startRadius = tier.startRadius * (0.86 + pseudoRandom(seed + 4) * 0.28)
      const radialLength = tier.radialLength * lengthVariation
      const frondHeight = tier.height * heightVariation
      const sway = (pseudoRandom(seed + 5) - 0.5) * 0.055
      const baseIndex = positions.length / 3

      for (let segment = 0; segment <= heightSegments; segment++) {
        const t = segment / heightSegments
        const radialProgress = 0.2 * t + 0.8 * t * t
        const centerRadius = startRadius + radialLength * radialProgress
        const centerY = -0.05
          + frondHeight * t
          + tier.arch * Math.sin(Math.PI * t)
          + Math.sin(Math.PI * t) * sway
        const centerX = Math.cos(angle) * centerRadius
          + Math.cos(angle + 1.1) * Math.sin(Math.PI * t) * 0.025
        const centerZ = Math.sin(angle) * centerRadius
          + Math.sin(angle + 1.1) * Math.sin(Math.PI * t) * 0.025
        const previousT = Math.max(0, t - 0.01)
        const nextT = Math.min(1, t + 0.01)
        const previousRadius = startRadius + radialLength * (0.2 * previousT + 0.8 * previousT * previousT)
        const nextRadius = startRadius + radialLength * (0.2 * nextT + 0.8 * nextT * nextT)
        const tangent = new THREE.Vector3(
          Math.cos(angle) * (nextRadius - previousRadius),
          (nextT - previousT) * frondHeight,
          Math.sin(angle) * (nextRadius - previousRadius),
        ).normalize()
        const sideVector = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize()
        const normalVector = new THREE.Vector3().crossVectors(tangent, sideVector).normalize()
        const tubeRadius = 0.008 + Math.pow(Math.sin(Math.PI * t), 0.72) * 0.035
          * (0.9 + pseudoRandom(seed + 6) * 0.2)

        for (let side = 0; side < ringSegments; side++) {
          const sideAngle = (side / ringSegments) * Math.PI * 2
          const radialX = sideVector.x * Math.cos(sideAngle) + normalVector.x * Math.sin(sideAngle)
          const radialY = sideVector.y * Math.cos(sideAngle) + normalVector.y * Math.sin(sideAngle)
          const radialZ = sideVector.z * Math.cos(sideAngle) + normalVector.z * Math.sin(sideAngle)
          positions.push(
            centerX + radialX * tubeRadius,
            centerY + radialY * tubeRadius,
            centerZ + radialZ * tubeRadius,
          )

          const color = rootColor.clone().lerp(tipColor, t)
          colors.push(color.r, color.g, color.b)
        }
      }

      for (let segment = 0; segment < heightSegments; segment++) {
        for (let side = 0; side < ringSegments; side++) {
          const nextSide = (side + 1) % ringSegments
          const a = baseIndex + segment * ringSegments + side
          const b = baseIndex + (segment + 1) * ringSegments + side
          const c = baseIndex + (segment + 1) * ringSegments + nextSide
          const d = baseIndex + segment * ringSegments + nextSide
          indices.push(a, b, d, b, c, d)
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

type FloraPlant = {
  x: number
  y: number
  z: number
  scaleXZ: number
  scaleY: number
  rotation: number
  quaternion: THREE.Quaternion
  paletteIndex: number
}

function pseudoRandom(index: number) {
  const value = Math.sin(index * 91.733 + 17.13) * 43758.5453
  return value - Math.floor(value)
}

function sampleFloraTerrain(x: number, z: number, scaleXZ: number) {
  const radius = 0.22 * scaleXZ
  const samples = [
    [x, z],
    [x + radius, z],
    [x - radius, z],
    [x, z + radius],
    [x, z - radius],
  ] as const
  const heights = samples.map(([sampleX, sampleZ]) => getSeabedHeightAt(sampleX, sampleZ))

  return { radius, samples, heights }
}

function createFloraPlacements(): FloraPlant[] {
  const colonies: Array<{ x: number; z: number; plants: FloraPlant[] }> = []
  const colonyTarget = 12

  for (let attempt = 0; attempt < 12000 && colonies.length < colonyTarget; attempt++) {
    const z = THREE.MathUtils.lerp(-1.48, 1.48, pseudoRandom(attempt * 11 + 1))
    const side = pseudoRandom(attempt * 11 + 2) < 0.5 ? -1 : 1
    const offset = THREE.MathUtils.lerp(1.05, 2.8, pseudoRandom(attempt * 11 + 3))
    const x = getChannelCenter(z) + side * offset
    const colonyIndex = colonies.length
    const extraShootCount = colonyIndex < 2 ? 3 : 2
    const candidatePlants: FloraPlant[] = []
    const mainScaleXZ = THREE.MathUtils.lerp(0.78, 1.12, pseudoRandom(attempt * 11 + 4))
    const mainScaleY = THREE.MathUtils.lerp(0.45, 0.68, pseudoRandom(attempt * 11 + 5))
    const mainAngle = pseudoRandom(attempt * 11 + 6) * Math.PI * 2
    const satelliteOffsets = Array.from({ length: extraShootCount }, (_, satelliteIndex) => {
      const angle = mainAngle + (satelliteIndex / extraShootCount) * Math.PI * 2
        + (pseudoRandom(attempt * 19 + satelliteIndex + 7) - 0.5) * 0.65
      const distance = THREE.MathUtils.lerp(
        0.42,
        0.58,
        pseudoRandom(attempt * 23 + satelliteIndex + 13),
      )
      return [Math.cos(angle) * distance, Math.sin(angle) * distance] as const
    })
    const plantSpecs = [
      { x, z, scaleXZ: mainScaleXZ, scaleY: mainScaleY },
      ...satelliteOffsets.map(([offsetX, offsetZ], index) => ({
        x: x + offsetX,
        z: z + offsetZ,
        scaleXZ: THREE.MathUtils.lerp(
          0.38,
          0.65,
          pseudoRandom(attempt * 29 + index + 17),
        ),
        scaleY: THREE.MathUtils.lerp(
          0.32,
          0.52,
          pseudoRandom(attempt * 31 + index + 19),
        ),
      })),
    ]

    if (colonies.some((colony) => Math.hypot(x - colony.x, z - colony.z) < 0.55)) continue

    let validColony = true
    for (const [plantIndex, plant] of plantSpecs.entries()) {
      const { radius, samples, heights } = sampleFloraTerrain(plant.x, plant.z, plant.scaleXZ)
      if (heights.some((height) => height <= WATER_LEVEL_Y + 0.045)) {
        validColony = false
        break
      }

      const wallClearance = Math.max(0.38, plant.scaleXZ * 0.56)
      if (samples.some(([sampleX, sampleZ]) =>
        Math.abs(sampleX) > innerWidth * 0.5 - wallClearance
        || Math.abs(sampleZ) > innerDepth * 0.5 - wallClearance,
      )) {
        validColony = false
        break
      }

      if (samples.some(([sampleX, sampleZ]) =>
        SEABED_PROP_ANCHORS.some((anchor) => Math.hypot(sampleX - anchor.x, sampleZ - anchor.z) < 0.8),
      )) {
        validColony = false
        break
      }

      const anchorY = Math.min(...heights) - 0.02
      const normal = new THREE.Vector3(
        heights[2] - heights[1],
        2 * radius,
        heights[4] - heights[3],
      ).normalize()
      const slopeQuaternion = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        normal,
      )
      const quaternion = new THREE.Quaternion().identity().slerp(slopeQuaternion, 0.55)
      const paletteIndex = plantIndex === 0
        ? Math.floor(pseudoRandom(attempt * 37 + 23) * 3)
        : Math.floor(pseudoRandom(attempt * 41 + plantIndex + 29) * 3)

      candidatePlants.push({
        x: plant.x,
        y: anchorY,
        z: plant.z,
        scaleXZ: plant.scaleXZ,
        scaleY: plant.scaleY,
        rotation: mainAngle + plantIndex * 1.71,
        quaternion,
        paletteIndex,
      })
    }

    if (validColony && candidatePlants.length === plantSpecs.length) {
      colonies.push({ x, z, plants: candidatePlants })
    }
  }

  if (colonies.length < 12) {
    throw new Error(`Unable to place enough alien flora colonies safely (${colonies.length}/12).`)
  }

  let farthestColony = 1
  let farthestDistance = -Infinity
  for (let index = 1; index < colonies.length; index++) {
    const distance = Math.hypot(
      colonies[0].x - colonies[index].x,
      colonies[0].z - colonies[index].z,
    )
    if (distance > farthestDistance) {
      farthestDistance = distance
      farthestColony = index
    }
  }

  const violetPatchColonies = [0, farthestColony]

  return colonies.flatMap((colony, colonyIndex) =>
    colony.plants.map((plant, plantIndex) => ({
      ...plant,
      paletteIndex: colonyIndex === violetPatchColonies[0]
        || (colonyIndex === violetPatchColonies[1] && plantIndex < 3)
        ? 3 + plant.paletteIndex % 2
        : plant.paletteIndex % 3,
    })),
  )
}

function createRockGeometry() {
  const geometry = new THREE.IcosahedronGeometry(1, 1)
  const positions = geometry.attributes.position
  const uvValues: number[] = []
  const colors: number[] = []
  let maxRadius = 0

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    const broadFacets = (1 - Math.abs(Math.sin(x * 5.2 + y * 3.7 - z * 4.8))) * 0.11
    const sharpFacets = (1 - Math.abs(Math.sin(x * 10.1 - y * 7.4 + z * 8.6))) * 0.065
    const mineralWave = Math.sin(x * 7.3 + y * 4.7 + z * 9.1) * 0.035
      + Math.cos(x * 13.1 - y * 8.2 + z * 5.4) * 0.025
    const displacement = 1 + broadFacets + sharpFacets + mineralWave
    const px = x * displacement
    const py = y * displacement
    const pz = z * displacement
    positions.setXYZ(i, px, py, pz)
    maxRadius = Math.max(maxRadius, Math.hypot(px, py, pz))
    const shade = 0.78 + pseudoRandom(i + 73) * 0.18
    colors.push(shade, shade * 0.98, shade * 0.94)
  }

  for (let i = 0; i < positions.count; i++) {
    positions.setXYZ(
      i,
      positions.getX(i) / maxRadius,
      positions.getY(i) / maxRadius,
      positions.getZ(i) / maxRadius,
    )
  }

  geometry.computeVertexNormals()
  const normals = geometry.attributes.normal
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    const nx = Math.abs(normals.getX(i))
    const ny = Math.abs(normals.getY(i))
    const nz = Math.abs(normals.getZ(i))

    if (nx >= ny && nx >= nz) uvValues.push(z * 0.75, y * 0.75)
    else if (ny >= nx && ny >= nz) uvValues.push(x * 0.75, z * 0.75)
    else uvValues.push(x * 0.75, y * 0.75)
  }

  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvValues, 2))
  geometry.setAttribute('uv2', new THREE.Float32BufferAttribute(uvValues, 2))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeBoundingSphere()
  return geometry
}

function createRockPlacements() {
  const placements: Array<{ x: number; y: number; z: number; size: number; rotation: number }> = []

  for (let attempt = 0; attempt < 2400 && placements.length < 22; attempt++) {
    const z = THREE.MathUtils.lerp(
      -innerDepth * 0.5 + 0.5,
      innerDepth * 0.5 - 0.5,
      pseudoRandom(attempt * 5 + 1),
    )
    const side = pseudoRandom(attempt * 5 + 2) < 0.5 ? -1 : 1
    const size = THREE.MathUtils.lerp(0.12, 0.34, pseudoRandom(attempt * 5 + 3))
    const bankPlacement = pseudoRandom(attempt * 5 + 4) < 0.72
    const offset = bankPlacement
      ? THREE.MathUtils.lerp(0.28 + size * 0.55, 0.72, pseudoRandom(attempt * 5 + 5))
      : THREE.MathUtils.lerp(1.65, 2.45, pseudoRandom(attempt * 5 + 5))
    const x = getChannelCenter(z) + side * offset
    const edgeMargin = size + 0.08

    if (Math.abs(x) > innerWidth * 0.5 - edgeMargin || Math.abs(z) > innerDepth * 0.5 - edgeMargin) continue
    if (SEABED_PROP_ANCHORS.some((anchor) => Math.hypot(x - anchor.x, z - anchor.z) < 0.78 + size)) continue
    if (placements.some((placed) => Math.hypot(x - placed.x, z - placed.z) < (size + placed.size) * 0.72)) continue

    placements.push({
      x,
      y: getSeabedHeightAt(x, z) - 0.08,
      z,
      size,
      rotation: pseudoRandom(attempt * 7 + 6) * Math.PI * 2,
    })
  }

  return placements
}

function createWetRockPlacements(dryRocks: ReturnType<typeof createRockPlacements>) {
  const placements: Array<{ x: number; y: number; z: number; size: number; rotation: number }> = []
  const poolRegions = [
    { minZ: -0.3, maxZ: 0.3, size: 0.25 },
    { minZ: 0.38, maxZ: 1, size: 0.29 },
  ]

  for (const [index, region] of poolRegions.entries()) {
    let bestPool: { x: number; z: number; clearance: number } | null = null
    for (let attempt = 0; attempt < 160; attempt++) {
      const z = THREE.MathUtils.lerp(region.minZ, region.maxZ, pseudoRandom(index * 1000 + attempt * 2 + 311))
      const offset = THREE.MathUtils.lerp(-0.15, 0.15, pseudoRandom(index * 1000 + attempt * 2 + 312))
      const x = getChannelCenter(z) + offset
      const dryClearance = Math.min(...dryRocks.map((rock) =>
        Math.hypot(x - rock.x, z - rock.z) - (region.size + rock.size) * 0.82,
      ))
      const wetClearance = Math.min(...placements.map((rock) =>
        Math.hypot(x - rock.x, z - rock.z) - (region.size + rock.size) * 0.9,
      ), Infinity)
      const clearance = Math.min(dryClearance, wetClearance)
      if (clearance > (bestPool?.clearance ?? -Infinity)) bestPool = { x, z, clearance }
    }

    if (bestPool && bestPool.clearance > 0) {
      placements.push({
        x: bestPool.x,
        y: WATER_LEVEL_Y - region.size * 0.16,
        z: bestPool.z,
        size: region.size,
        rotation: pseudoRandom(index + 311) * Math.PI * 2,
      })
    }
  }

  for (let attempt = 0; attempt < 1600 && placements.length < 10; attempt++) {
    const z = THREE.MathUtils.lerp(-1.68, 1.68, pseudoRandom(attempt * 5 + 41))
    const side = pseudoRandom(attempt * 5 + 42) < 0.5 ? -1 : 1
    const size = THREE.MathUtils.lerp(0.18, 0.31, pseudoRandom(attempt * 5 + 43))
    const x = getChannelCenter(z) + side * (getChannelHalfWidth(z) + 0.035)
    if (SEABED_PROP_ANCHORS.some((anchor) => Math.hypot(x - anchor.x, z - anchor.z) < 0.78 + size)) continue
    if (dryRocks.some((rock) => Math.hypot(x - rock.x, z - rock.z) < (size + rock.size) * 0.82)) continue
    if (placements.some((rock) => Math.hypot(x - rock.x, z - rock.z) < (size + rock.size) * 0.9)) continue

    const shorelineHeight = Math.min(getSeabedHeightAt(x, z), WATER_LEVEL_Y)
    placements.push({
      x,
      y: shorelineHeight - size * 0.16,
      z,
      size,
      rotation: pseudoRandom(attempt * 7 + 44) * Math.PI * 2,
    })
  }

  return placements
}

function createWaterTextures() {
  const size = 512
  const normalCanvas = document.createElement('canvas')
  const causticsCanvas = document.createElement('canvas')
  normalCanvas.width = normalCanvas.height = size
  causticsCanvas.width = causticsCanvas.height = size

  const normalContext = normalCanvas.getContext('2d')
  const causticsContext = causticsCanvas.getContext('2d')
  if (!normalContext || !causticsContext) {
    throw new Error('Canvas 2D context is required to create the seabed water textures.')
  }

  const normalImage = normalContext.createImageData(size, size)
  const causticsImage = causticsContext.createImageData(size, size)
  const tau = Math.PI * 2
  const sine = new Float32Array(size)
  const cosine = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    sine[i] = Math.sin(tau * i / size)
    cosine[i] = Math.cos(tau * i / size)
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const indexA = (3 * x + 2 * y) & (size - 1)
      const indexB = (2 * x - 3 * y) & (size - 1)
      const indexC = (5 * x + 4 * y) & (size - 1)
      const sinC = sine[indexC]
      const dx =
        cosine[indexA] * 0.42 * 3
        + cosine[indexB] * 0.28 * 2
        - sinC * 0.16 * 5
      const dy =
        cosine[indexA] * 0.42 * 2
        - cosine[indexB] * 0.28 * 3
        - sinC * 0.16 * 4
      const nx = -dx * 0.055
      const ny = -dy * 0.055
      const normalLength = Math.hypot(nx, ny, 1)
      const index = (y * size + x) * 4
      normalImage.data[index] = (nx / normalLength * 0.5 + 0.5) * 255
      normalImage.data[index + 1] = (ny / normalLength * 0.5 + 0.5) * 255
      normalImage.data[index + 2] = (1 / normalLength * 0.5 + 0.5) * 255
      normalImage.data[index + 3] = 255

      const crossing = Math.abs(
        sine[(4 * x + 3 * y) & (size - 1)] * sine[(3 * x - 5 * y) & (size - 1)],
      )
      const filament = Math.abs(
        sine[(7 * x - 2 * y) & (size - 1)] * cosine[(2 * x + 6 * y) & (size - 1)],
      )
      const caustic = Math.pow(Math.max(0, (crossing - 0.68) / 0.32), 2.4)
      const foam = Math.pow(Math.max(0, (filament - 0.94) / 0.06), 1.8)
      const glow = Math.min(1, caustic * 0.82 + foam * 0.42)
      causticsImage.data[index] = 2 + glow * 48
      causticsImage.data[index + 1] = 5 + glow * 198
      causticsImage.data[index + 2] = 10 + glow * 220
      causticsImage.data[index + 3] = 255
    }
  }

  normalContext.putImageData(normalImage, 0, 0)
  causticsContext.putImageData(causticsImage, 0, 0)

  const waterNormalMap = new THREE.CanvasTexture(normalCanvas)
  const causticsMap = new THREE.CanvasTexture(causticsCanvas)
  waterNormalMap.wrapS = waterNormalMap.wrapT = THREE.RepeatWrapping
  waterNormalMap.repeat.set(3, 2)
  causticsMap.wrapS = causticsMap.wrapT = THREE.RepeatWrapping
  causticsMap.repeat.set(2, 1)
  causticsMap.colorSpace = THREE.SRGBColorSpace
  const causticsOverlayMap = causticsMap.clone()
  causticsOverlayMap.repeat.set(2.7, 1.4)
  causticsOverlayMap.center.set(0.5, 0.5)
  causticsOverlayMap.rotation = 0.47

  return { waterNormalMap, causticsMap, causticsOverlayMap }
}

function configurePbrTextures(textures: THREE.Texture[]) {
  for (const texture of textures) {
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(4, 2)
    texture.anisotropy = 8
  }
  textures[0].colorSpace = THREE.SRGBColorSpace
}

function AlienSeabedWithTextures() {
  const [colorMap, normalMap, roughnessMap] = useTexture([
    `${import.meta.env.BASE_URL}textures/seabed/Rock035_1K-JPG_Color.jpg`,
    `${import.meta.env.BASE_URL}textures/seabed/Rock035_1K-JPG_NormalGL.jpg`,
    `${import.meta.env.BASE_URL}textures/seabed/Rock035_1K-JPG_Roughness.jpg`,
  ])
  useLayoutEffect(() => {
    configurePbrTextures([colorMap, normalMap, roughnessMap])
  }, [colorMap, normalMap, roughnessMap])

  const terrainGeometry = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(innerWidth, innerDepth, 144, 144)
    geometry.rotateX(-Math.PI / 2)
    const position = geometry.attributes.position
    const colors: number[] = []

    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const z = position.getZ(i)
      const y = getSeabedHeightAt(x, z)
      position.setY(i, y)

      const wetness = 1 - smoothstep(WATER_LEVEL_Y - 0.04, WATER_LEVEL_Y + 0.10, y)
      const deepBed = 1 - smoothstep(SEABED_BOTTOM_Y + 0.10, SEABED_BOTTOM_Y + 0.19, y)
      const shade = 1 - wetness * 0.16
      colors.push(shade - deepBed * 0.055, shade - wetness * 0.025, shade + deepBed * 0.03)
    }

    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geometry.setAttribute('uv2', geometry.attributes.uv.clone())
    position.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    return geometry
  }, [])

  const lowerBlockGeometry = useMemo(() => createLowerBlockGeometry(), [])
  const floraRootGeometry = useMemo(() => createFloraRootGeometry(), [])
  const floraFrondsGeometry = useMemo(() => createFloraFrondsGeometry(), [])
  const rockGeometry = useMemo(() => createRockGeometry(), [])
  const waterSurfaceGeometry = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(innerWidth - 0.04, innerDepth - 0.04, 48, 48)
    geometry.rotateX(-Math.PI / 2)
    return geometry
  }, [])
  const rockPlacements = useMemo(() => createRockPlacements(), [])
  const wetRockPlacements = useMemo(() => createWetRockPlacements(rockPlacements), [rockPlacements])
  const waterTextures = useMemo(() => createWaterTextures(), [])
  const { waterNormalMap, causticsMap, causticsOverlayMap } = waterTextures
  const waterTexturesRef = useRef(waterTextures)

  const terrainMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: '#9fb0c4',
    map: colorMap,
    normalMap,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughness: 0.96,
    metalness: 0.02,
    roughnessMap,
    side: THREE.DoubleSide,
  }), [colorMap, normalMap, roughnessMap])

  const watercourseMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#0e7490',
    emissive: '#06b6d4',
    emissiveMap: causticsMap,
    emissiveIntensity: 0.85,
    normalMap: waterNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    transparent: true,
    opacity: 0.78,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
  }), [causticsMap, waterNormalMap])

  const causticsOverlayMaterial = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#22d3ee',
    map: causticsOverlayMap,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  }), [causticsOverlayMap])

  const wetRockMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#6b7c8e',
    vertexColors: true,
    map: colorMap,
    normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.58,
    roughnessMap,
    metalness: 0.03,
    clearcoat: 0.08,
    clearcoatRoughness: 0.35,
  }), [colorMap, normalMap, roughnessMap])

  const floraRootMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.76,
    metalness: 0.02,
    emissive: '#25180f',
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
  }), [])

  const warmFloraMaterials = useMemo(() => ['#d95f18', '#ea580c', '#f59e0b'].map((color) =>
    new THREE.MeshStandardMaterial({
      color,
      vertexColors: true,
      roughness: 0.76,
      metalness: 0.02,
      emissive: color,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    }),
  ), [])

  const violetFloraMaterials = useMemo(() => ['#7e22ce', '#a855f7'].map((color) =>
    new THREE.MeshStandardMaterial({
      color,
      vertexColors: true,
      roughness: 0.76,
      metalness: 0.02,
      emissive: color,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    }),
  ), [])

  const floraFrondsRefs = useRef<Array<THREE.Mesh | null>>([])

  const floraPlacements = useMemo(() => createFloraPlacements(), [])

  const stoneMaterial = terrainMaterial

  useEffect(() => () => {
    terrainGeometry.dispose()
    lowerBlockGeometry.dispose()
    floraRootGeometry.dispose()
    floraFrondsGeometry.dispose()
    rockGeometry.dispose()
    waterSurfaceGeometry.dispose()
    terrainMaterial.dispose()
    watercourseMaterial.dispose()
    causticsOverlayMaterial.dispose()
    wetRockMaterial.dispose()
    waterNormalMap.dispose()
    causticsMap.dispose()
    causticsOverlayMap.dispose()
    floraRootMaterial.dispose()
    warmFloraMaterials.forEach((material) => material.dispose())
    violetFloraMaterials.forEach((material) => material.dispose())
  }, [
    terrainGeometry,
    lowerBlockGeometry,
    floraRootGeometry,
    floraFrondsGeometry,
    rockGeometry,
    waterSurfaceGeometry,
    terrainMaterial,
    watercourseMaterial,
    causticsOverlayMaterial,
    wetRockMaterial,
    waterNormalMap,
    causticsMap,
    causticsOverlayMap,
    floraRootMaterial,
    warmFloraMaterials,
    violetFloraMaterials,
  ])

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime
    const textures = waterTexturesRef.current
    textures.waterNormalMap.offset.y = (textures.waterNormalMap.offset.y + delta * 0.035) % 1
    textures.waterNormalMap.offset.x = Math.sin(time * 0.19) * 0.008
    textures.causticsMap.offset.y = (textures.causticsMap.offset.y + delta * 0.021) % 1
    textures.causticsMap.offset.x = Math.sin(time * 0.16 + 0.8) * 0.006
    textures.causticsOverlayMap.offset.y = (textures.causticsOverlayMap.offset.y + delta * 0.013) % 1
    textures.causticsOverlayMap.offset.x = Math.sin(time * 0.13 + 1.7) * 0.01

    floraFrondsRefs.current.forEach((fronds, index) => {
      if (!fronds) return
      const phase = index * 1.37
      fronds.rotation.x = Math.sin(time * 0.78 + phase) * 0.032
      fronds.rotation.z = Math.cos(time * 0.63 + phase) * 0.032
      fronds.scale.y = floraPlacements[index].scaleY
        * (1 + Math.sin(time * 0.56 + phase) * 0.025)
    })
  })

  return (
    <group>
      <mesh
        geometry={terrainGeometry}
        material={terrainMaterial}
        receiveShadow
        raycast={() => null}
      />
      <mesh
        geometry={lowerBlockGeometry}
        material={terrainMaterial}
        receiveShadow
        raycast={() => null}
      />
      <mesh
        geometry={waterSurfaceGeometry}
        material={watercourseMaterial}
        position={[0, WATER_LEVEL_Y, 0]}
        raycast={() => null}
      />
      <mesh
        geometry={waterSurfaceGeometry}
        material={causticsOverlayMaterial}
        position={[0, WATER_LEVEL_Y + 0.008, 0]}
        raycast={() => null}
      />
      {rockPlacements.map((rock, index) => (
        <mesh
          key={`rock-${index}`}
          geometry={rockGeometry}
          material={stoneMaterial}
          position={[rock.x, rock.y, rock.z]}
          rotation={[0, rock.rotation, 0]}
          scale={[rock.size, rock.size * 0.72, rock.size * 0.82]}
          castShadow
          receiveShadow
          raycast={() => null}
        />
      ))}
      {wetRockPlacements.map((rock, index) => (
        <mesh
          key={`wet-rock-${index}`}
          geometry={rockGeometry}
          material={wetRockMaterial}
          position={[rock.x, rock.y - 0.035, rock.z]}
          rotation={[0, rock.rotation, 0]}
          scale={[rock.size, rock.size * 0.58, rock.size * 0.82]}
          castShadow
          receiveShadow
          raycast={() => null}
        />
      ))}
      <mesh
        position={[0, SEABED_BOTTOM_Y - 0.006, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <planeGeometry args={[innerWidth, innerDepth]} />
        <meshStandardMaterial color="#0f172a" roughness={0.82} metalness={0.06} />
      </mesh>
      {floraPlacements.map((placement, index) => (
        <group
          key={index}
          position={[placement.x, placement.y, placement.z]}
          quaternion={placement.quaternion}
        >
          <group rotation={[0, placement.rotation, 0]}>
            <mesh
              geometry={floraRootGeometry}
              material={floraRootMaterial}
              scale={[placement.scaleXZ, placement.scaleY, placement.scaleXZ]}
              raycast={() => null}
            />
            <mesh
              ref={(mesh) => {
                floraFrondsRefs.current[index] = mesh
              }}
              geometry={floraFrondsGeometry}
              material={placement.paletteIndex < 3
                ? warmFloraMaterials[placement.paletteIndex]
                : violetFloraMaterials[placement.paletteIndex - 3]}
              scale={[placement.scaleXZ, placement.scaleY, placement.scaleXZ]}
              frustumCulled={false}
              raycast={() => null}
            />
          </group>
        </group>
      ))}
      <pointLight
        position={[0, 0.4, 0.5]}
        intensity={12}
        distance={9}
        decay={2}
        color="#fed7aa"
      />
      <pointLight
        position={[0, WATER_LEVEL_Y + 0.12, 0]}
        intensity={5}
        distance={5}
        decay={2}
        color="#22d3ee"
      />
    </group>
  )
}

export function AlienSeabed() {
  return (
    <Suspense fallback={null}>
      <AlienSeabedWithTextures />
    </Suspense>
  )
}
