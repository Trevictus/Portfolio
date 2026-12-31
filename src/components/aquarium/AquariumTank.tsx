import { Float } from '@react-three/drei'
import * as THREE from 'three'
import { AlienSeabed, SEABED_MAX_CREST_Y } from './AlienSeabed'

export const TANK_DIMENSIONS = {
  width: 8,
  height: 4.125,
  depth: 4.15,
  sandHeight: 0.18,
  wallThickness: 0.035,
} as const

export const TANK_INNER_BOUNDS = {
  minX: -TANK_DIMENSIONS.width / 2 + TANK_DIMENSIONS.wallThickness,
  maxX: TANK_DIMENSIONS.width / 2 - TANK_DIMENSIONS.wallThickness,
  minY: SEABED_MAX_CREST_Y + 0.25,
  maxY: TANK_DIMENSIONS.height / 2 - TANK_DIMENSIONS.wallThickness,
  minZ: -TANK_DIMENSIONS.depth / 2 + TANK_DIMENSIONS.wallThickness,
  maxZ: TANK_DIMENSIONS.depth / 2 - TANK_DIMENSIONS.wallThickness,
} as const

export function AquariumTank() {
  const halfWidth = TANK_DIMENSIONS.width / 2
  const halfHeight = TANK_DIMENSIONS.height / 2
  const halfDepth = TANK_DIMENSIONS.depth / 2
  const innerHeight = TANK_INNER_BOUNDS.maxY - TANK_INNER_BOUNDS.minY
  const innerWidth = TANK_INNER_BOUNDS.maxX - TANK_INNER_BOUNDS.minX
  const innerDepth = TANK_INNER_BOUNDS.maxZ - TANK_INNER_BOUNDS.minZ

  const bubbles = Array.from({ length: 28 }, (_, index) => ({
    position: [
      ((index * 37) % 100) / 100 * innerWidth - innerWidth / 2,
      ((index * 53) % 100) / 100 * innerHeight + TANK_INNER_BOUNDS.minY,
      ((index * 71) % 100) / 100 * innerDepth - innerDepth / 2,
    ] as [number, number, number],
    size: 0.015 + (index % 4) * 0.008,
  }))

  return (
    <group>
      <AlienSeabed />
      {[-halfWidth + TANK_DIMENSIONS.wallThickness / 2, halfWidth - TANK_DIMENSIONS.wallThickness / 2].map((x) => (
        <mesh key={x} position={[x, 0, 0]} raycast={() => null}>
          <boxGeometry args={[TANK_DIMENSIONS.wallThickness, TANK_DIMENSIONS.height - TANK_DIMENSIONS.wallThickness * 2, TANK_DIMENSIONS.depth]} />
          <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.11} roughness={0.08} metalness={0.1} depthWrite={false} />
        </mesh>
      ))}
      {[-halfDepth + TANK_DIMENSIONS.wallThickness / 2, halfDepth - TANK_DIMENSIONS.wallThickness / 2].map((z) => (
        <mesh key={z} position={[0, 0, z]} raycast={() => null}>
          <boxGeometry args={[TANK_DIMENSIONS.width, TANK_DIMENSIONS.height - TANK_DIMENSIONS.wallThickness * 2, TANK_DIMENSIONS.wallThickness]} />
          <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.11} roughness={0.08} metalness={0.1} depthWrite={false} />
        </mesh>
      ))}
      <mesh position={[0, halfHeight - TANK_DIMENSIONS.wallThickness / 2, 0]} raycast={() => null}>
        <boxGeometry args={[TANK_DIMENSIONS.width, TANK_DIMENSIONS.wallThickness, TANK_DIMENSIONS.depth]} />
        <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.11} roughness={0.08} metalness={0.1} depthWrite={false} />
      </mesh>
      <lineSegments raycast={() => null}>
        <edgesGeometry args={[new THREE.BoxGeometry(
          TANK_DIMENSIONS.width,
          TANK_DIMENSIONS.height,
          TANK_DIMENSIONS.depth,
        ), 15]} />
        <lineBasicMaterial color="#67e8f9" transparent opacity={0.38} toneMapped={false} />
      </lineSegments>
      {bubbles.map((bubble, index) => (
        <Float key={index} speed={1 + (index % 3) * 0.35} floatIntensity={0.18} rotationIntensity={0}>
          <mesh position={bubble.position} raycast={() => null}>
            <sphereGeometry args={[bubble.size, 8, 8]} />
            <meshBasicMaterial color="#aaffff" toneMapped={false} />
          </mesh>
        </Float>
      ))}
    </group>
  )
}
