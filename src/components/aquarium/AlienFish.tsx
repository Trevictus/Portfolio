import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import * as THREE from 'three'
import type { Project } from '../../data/portfolioData'
import { AtollaJellyfish } from './creatures/AtollaJellyfish'
import { AbyssalBlobFish } from './creatures/AbyssalBlobFish'
import { MandarinFish } from './creatures/MandarinFish'
import { FringeheadFish } from './creatures/FringeheadFish'
import { GltfCreature } from './creatures/GltfCreature'
import { TANK_INNER_BOUNDS } from './AquariumTank'

interface AlienFishProps {
  project: Project
  position: readonly [number, number, number]
  onSelect: (project: Project) => void
  explored: boolean
}

const sharedCreaturePositions: THREE.Vector3[] = []

interface CreatureErrorBoundaryProps {
  children: ReactNode
  fallback: ReactNode
}

interface CreatureErrorBoundaryState {
  failed: boolean
}

class CreatureErrorBoundary extends Component<CreatureErrorBoundaryProps, CreatureErrorBoundaryState> {
  state: CreatureErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): CreatureErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Keep missing or invalid GLB assets silent and show the procedural creature.
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export function AlienFish({ project, position, onSelect, explored }: AlienFishProps) {
  const group = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const start = useMemo(() => Math.random() * Math.PI * 2, [])
  const targetSize = project.tier === 1 ? 1.65 : project.tier === 2 ? 1.20 : project.tier === 3 ? 0.85 : 0.55
  const [normalizedSize, setNormalizedSize] = useState(() => new THREE.Vector3(targetSize, targetSize, targetSize))
  const normalizedSizeRef = useRef(new THREE.Vector3(targetSize, targetSize, targetSize))
  const velocityRef = useRef(new THREE.Vector3())
  const initialPositionRef = useRef(new THREE.Vector3(...position))
  const sharedPositionRef = useRef(initialPositionRef.current.clone())
  const waypointRef = useRef(initialPositionRef.current.clone())
  const pauseRemainingRef = useRef(0)
  const locomotionSpeedRef = useRef(0)
  const hoverTimeoutRef = useRef<number | null>(null)
  const speed = project.tier === 1 ? 0.32 : project.tier === 2 ? 0.38 : project.tier === 3 ? 0.72 : 0.64
  const steeringTemp = useMemo(() => ({
    desired: new THREE.Vector3(),
    offset: new THREE.Vector3(),
    separation: new THREE.Vector3(),
    wallForce: new THREE.Vector3(),
  }), [])

  useEffect(() => () => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current)
    }
  }, [])

  const handleNormalizedSizeChange = useMemo(() => (size: THREE.Vector3) => {
    normalizedSizeRef.current.copy(size)
    setNormalizedSize((current) => current.distanceToSquared(size) < 0.000001 ? current : size.clone())
  }, [])

  const chooseWaypoint = useCallback(() => {
    const radius = targetSize * 0.55
    const minX = TANK_INNER_BOUNDS.minX + radius
    const maxX = TANK_INNER_BOUNDS.maxX - radius
    const minZ = TANK_INNER_BOUNDS.minZ + radius
    const maxZ = TANK_INNER_BOUNDS.maxZ - radius
    const minY = TANK_INNER_BOUNDS.minY + radius
    const maxY = TANK_INNER_BOUNDS.maxY - radius

    waypointRef.current.set(
      THREE.MathUtils.randFloat(minX, maxX),
      THREE.MathUtils.randFloat(minY, maxY),
      THREE.MathUtils.randFloat(minZ, maxZ),
    )
  }, [targetSize])

  useEffect(() => {
    const sharedPosition = sharedPositionRef.current
    sharedCreaturePositions.push(sharedPosition)
    chooseWaypoint()
    return () => {
      const index = sharedCreaturePositions.indexOf(sharedPosition)
      if (index !== -1) sharedCreaturePositions.splice(index, 1)
    }
  }, [chooseWaypoint])

  useFrame(({ clock }, delta) => {
    if (!group.current) return
    const pos = group.current.position
    const dt = Math.min(delta, 0.05)
    const radius = targetSize * 0.55
    const minX = TANK_INNER_BOUNDS.minX + radius
    const maxX = TANK_INNER_BOUNDS.maxX - radius
    const minY = TANK_INNER_BOUNDS.minY + radius
    const maxY = TANK_INNER_BOUNDS.maxY - radius
    const minZ = TANK_INNER_BOUNDS.minZ + radius
    const maxZ = TANK_INNER_BOUNDS.maxZ - radius

    const waypointDistanceSq = waypointRef.current.distanceToSquared(pos)
    if (waypointDistanceSq < (project.tier === 3 ? 0.32 : 0.38) * (project.tier === 3 ? 0.32 : 0.38)) {
      if (project.tier === 3 && pauseRemainingRef.current <= 0) {
        pauseRemainingRef.current = THREE.MathUtils.randFloat(1.2, 2)
      }
      chooseWaypoint()
    }

    steeringTemp.desired.subVectors(waypointRef.current, pos)
    if (steeringTemp.desired.lengthSq() > 0.0001) steeringTemp.desired.normalize()
    steeringTemp.desired.multiplyScalar(speed)

    steeringTemp.wallForce.set(0, 0, 0)
    const wallZoneX = (maxX - minX) * 0.2
    const wallZoneY = (maxY - minY) * 0.2
    const wallZoneZ = (maxZ - minZ) * 0.2
    const leftPressure = THREE.MathUtils.clamp((pos.x - minX) / wallZoneX, 0, 1)
    const rightPressure = THREE.MathUtils.clamp((maxX - pos.x) / wallZoneX, 0, 1)
    const bottomPressure = THREE.MathUtils.clamp((pos.y - minY) / wallZoneY, 0, 1)
    const topPressure = THREE.MathUtils.clamp((maxY - pos.y) / wallZoneY, 0, 1)
    const frontPressure = THREE.MathUtils.clamp((pos.z - minZ) / wallZoneZ, 0, 1)
    const backPressure = THREE.MathUtils.clamp((maxZ - pos.z) / wallZoneZ, 0, 1)
    steeringTemp.wallForce.x += (1 - leftPressure) * (1 - leftPressure) * 0.8
    steeringTemp.wallForce.x -= (1 - rightPressure) * (1 - rightPressure) * 0.8
    steeringTemp.wallForce.y += (1 - bottomPressure) * (1 - bottomPressure) * 0.7
    steeringTemp.wallForce.y -= (1 - topPressure) * (1 - topPressure) * 0.7
    steeringTemp.wallForce.z += (1 - frontPressure) * (1 - frontPressure) * 0.8
    steeringTemp.wallForce.z -= (1 - backPressure) * (1 - backPressure) * 0.8
    steeringTemp.desired.add(steeringTemp.wallForce)

    steeringTemp.separation.set(0, 0, 0)
    for (const otherPosition of sharedCreaturePositions) {
      if (otherPosition === sharedPositionRef.current) continue
      steeringTemp.offset.subVectors(pos, otherPosition)
      const distanceSq = steeringTemp.offset.lengthSq()
      if (distanceSq > 0.0001 && distanceSq < 1.44) {
        const distance = Math.sqrt(distanceSq)
        steeringTemp.offset.multiplyScalar((1 - distance / 1.2) / distance)
        steeringTemp.separation.add(steeringTemp.offset)
      }
    }
    steeringTemp.desired.addScaledVector(steeringTemp.separation, 0.8)

    if (project.tier === 1) {
      const pulseTime = (clock.elapsedTime + start) % 3.8
      if (pulseTime < 1.65) steeringTemp.desired.y += 0.18
      steeringTemp.desired.multiplyScalar(hovered ? 0.75 : 1)
    } else if (project.tier === 3 && pauseRemainingRef.current > 0) {
      pauseRemainingRef.current = Math.max(0, pauseRemainingRef.current - dt)
      steeringTemp.desired.set(0, 0, 0)
    } else if (project.tier === 4) {
      steeringTemp.desired.multiplyScalar(hovered ? 0.38 : 1)
    } else {
      steeringTemp.desired.multiplyScalar(hovered ? 0.75 : 1)
    }

    const steeringResponse = project.tier === 2 ? 1.15 : project.tier === 1 ? 1.4 : project.tier === 3 ? 3.2 : project.tier === 4 ? 3.4 : 2.6
    velocityRef.current.x = THREE.MathUtils.damp(velocityRef.current.x, steeringTemp.desired.x, steeringResponse, dt)
    velocityRef.current.y = THREE.MathUtils.damp(velocityRef.current.y, steeringTemp.desired.y, steeringResponse, dt)
    velocityRef.current.z = THREE.MathUtils.damp(velocityRef.current.z, steeringTemp.desired.z, steeringResponse, dt)
    pos.addScaledVector(velocityRef.current, dt)

    pos.x = THREE.MathUtils.clamp(pos.x, minX, maxX)
    pos.y = THREE.MathUtils.clamp(pos.y, minY, maxY)
    pos.z = THREE.MathUtils.clamp(pos.z, minZ, maxZ)
    sharedPositionRef.current.copy(pos)

    if (project.tier === 1) {
      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, 0, 5, dt)
      group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, 0, 5, dt)
      const jellyYaw = THREE.MathUtils.clamp(Math.atan2(velocityRef.current.x, velocityRef.current.z) * 0.18, -12 * THREE.MathUtils.DEG2RAD, 12 * THREE.MathUtils.DEG2RAD)
      let yawDelta = jellyYaw - group.current.rotation.y
      yawDelta = Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta))
      group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, group.current.rotation.y + yawDelta, 2.2, dt)
    } else {
      const heading = Math.atan2(velocityRef.current.x, velocityRef.current.z)
      let yawDelta = heading - group.current.rotation.y
      yawDelta = Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta))
      const targetYaw = group.current.rotation.y + yawDelta
      group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, targetYaw, project.tier === 2 ? 1.6 : project.tier === 3 ? 4.8 : 3.8, dt)
      const speedAmount = velocityRef.current.length()
      const desiredRoll = THREE.MathUtils.clamp(
        -yawDelta * (project.tier === 4 ? 0.52 : 0.38),
        project.tier === 4 ? -0.30 : -0.22,
        project.tier === 4 ? 0.30 : 0.22,
      )
      group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, desiredRoll, project.tier === 2 ? 2 : project.tier === 4 ? 4.2 : 3.4, dt)
      const desiredPitch = THREE.MathUtils.clamp(
        velocityRef.current.y * (project.tier === 2 ? 0.12 : project.tier === 4 ? 0.22 : 0.16),
        project.tier === 4 ? -0.28 : -0.20,
        project.tier === 4 ? 0.28 : 0.20,
      )
      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, desiredPitch * Math.min(1, speedAmount), 3, dt)
    }
    locomotionSpeedRef.current = THREE.MathUtils.damp(
      locomotionSpeedRef.current,
      velocityRef.current.length() / speed,
      5,
      dt,
    )
  })

  useLayoutEffect(() => {
    group.current?.position.copy(initialPositionRef.current)
  }, [])

  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current)
      hoverTimeoutRef.current = null
    }
    setHovered(true)
    document.body.style.cursor = 'pointer'
  }

  const handleOut = () => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current)
    }
    hoverTimeoutRef.current = window.setTimeout(() => {
      setHovered(false)
      document.body.style.cursor = 'default'
      hoverTimeoutRef.current = null
    }, 45)
  }

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect(project)
  }

  const proceduralCreature = (
    <>
      {project.tier === 1 && <AtollaJellyfish hovered={hovered} fishColor={project.fishColor} />}
      {project.tier === 2 && <AbyssalBlobFish hovered={hovered} fishColor={project.fishColor} />}
      {project.tier === 3 && <MandarinFish hovered={hovered} fishColor={project.fishColor} />}
      {project.tier === 4 && <FringeheadFish hovered={hovered} fishColor={project.fishColor} />}
    </>
  )

  return (
    <group ref={group}>
      {project.modelFile ? (
        <CreatureErrorBoundary fallback={proceduralCreature}>
          <Suspense fallback={proceduralCreature}>
            <GltfCreature
              modelFile={project.modelFile}
              tier={project.tier}
              modelScale={project.modelScale ?? 1}
              modelRotationY={project.modelRotationY ?? 0}
              hovered={hovered}
              locomotionSpeedRef={locomotionSpeedRef}
              title={project.title}
              onPointerOver={handleOver}
              onPointerOut={handleOut}
              onClick={handleClick}
              onNormalizedSizeChange={handleNormalizedSizeChange}
            />
          </Suspense>
        </CreatureErrorBoundary>
      ) : (
        <group
          onPointerOver={handleOver}
          onPointerOut={handleOut}
          onClick={handleClick}
        >
          {proceduralCreature}
        </group>
      )}
      {hovered && (
        <mesh position={[0, -normalizedSize.y * 0.52, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[Math.max(normalizedSize.x, normalizedSize.z) * 0.36, 0.012, 8, 32]} />
          <meshBasicMaterial color={project.fishColor} transparent opacity={0.78} toneMapped={false} />
        </mesh>
      )}
      {explored && (
        <mesh position={[0, -0.66, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[0.42, 0.018, 8, 24]} />
          <meshBasicMaterial color="#fff" transparent opacity={0.72} />
        </mesh>
      )}
    </group>
  )
}
