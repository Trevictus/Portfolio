import { Html, useGLTF } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import * as THREE from 'three'
import { SkeletonUtils } from 'three-stdlib'
import {
  getSeabedHeightAt,
  SEABED_PROP_ANCHORS,
} from './AlienSeabed'

export type SeabedSection = 'hardSkills' | 'softSkills' | 'contact' | 'easterEgg'

interface SeabedInteractivePropsProps {
  onSelectSection: (section: SeabedSection) => void
}

interface Anchor {
  x: number
  y: number
  z: number
}

interface PreparedModel {
  object: THREE.Group
  size: THREE.Vector3
  bounds: THREE.Box3
  materials: {
    material: THREE.MeshStandardMaterial
    emissive: THREE.Color
    intensity: number
  }[]
}

interface ModelInstanceProps {
  source: THREE.Object3D
  sourceName: string
  targetSize: number
  anchor: Anchor
  position: [number, number, number]
  rotation: [number, number, number]
  hovered: boolean
  buryDepth?: number
  grounded?: boolean
  groundingOffsets?: [number, number][]
  preparedModel?: PreparedModel
}

const MODEL_URLS = {
  ovni: `${import.meta.env.BASE_URL}models/ovni_low_poly.glb`,
  skull: `${import.meta.env.BASE_URL}models/alien_skull.glb`,
  femur: `${import.meta.env.BASE_URL}models/femur.glb`,
  column: `${import.meta.env.BASE_URL}models/column.glb`,
  scroll: `${import.meta.env.BASE_URL}models/scroll.glb`,
} as const

const auxiliaryMeshName = /shadow|ground|floor|plane|disc|grid/i
const hoverEmissive = new THREE.Color('#62ffe0')

function getRotatedVerticalBounds(size: THREE.Vector3, rotation: [number, number, number]) {
  const euler = new THREE.Euler(...rotation)
  let minimum = Infinity
  let maximum = -Infinity

  for (const x of [-size.x / 2, size.x / 2]) {
    for (const y of [0, size.y]) {
      for (const z of [-size.z / 2, size.z / 2]) {
        const rotatedY = new THREE.Vector3(x, y, z).applyEuler(euler).y
        minimum = Math.min(minimum, rotatedY)
        maximum = Math.max(maximum, rotatedY)
      }
    }
  }

  return { minimum, maximum }
}

function getModelPlacementY(
  anchor: Anchor,
  position: [number, number, number],
  size: THREE.Vector3,
  rotation: [number, number, number],
  buryDepth: number,
  groundingOffsets?: [number, number][],
) {
  const sampleOffsets = groundingOffsets ?? [[0, 0]]
  const surfaceY = Math.max(...sampleOffsets.map(([x, z]) =>
    getSeabedHeightAt(anchor.x + position[0] + x, anchor.z + position[2] + z),
  ))
  const seabedOffset = surfaceY - anchor.y - 0.02
  return position[1] + seabedOffset - getRotatedVerticalBounds(size, rotation).minimum - buryDepth
}

function isAuxiliaryMesh(mesh: THREE.Mesh) {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
  const hasAuxiliaryName = auxiliaryMeshName.test(
    `${mesh.name} ${materials.map((material) => material.name).join(' ')}`,
  )
  if (hasAuxiliaryName) return true

  const bounds = new THREE.Box3().setFromObject(mesh)
  const size = bounds.getSize(new THREE.Vector3())
  const horizontalSize = Math.max(size.x, size.z)
  return horizontalSize > 0 && size.y <= horizontalSize * 0.015
}

function prepareModel(
  source: THREE.Object3D,
  sourceName: string,
  targetSize: number,
  disableRaycast = false,
): PreparedModel {
  const clone = SkeletonUtils.clone(source)
  const auxiliaryMeshes: THREE.Mesh[] = []
  clone.traverse((child) => {
    if (child instanceof THREE.Mesh && isAuxiliaryMesh(child)) auxiliaryMeshes.push(child)
  })
  auxiliaryMeshes.forEach((mesh) => mesh.parent?.remove(mesh))

  const materials: PreparedModel['materials'] = []
  clone.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    if (disableRaycast) child.raycast = () => null

    const cloneMaterial = (material: THREE.Material) => {
      const materialClone = material.clone()
      if (materialClone instanceof THREE.MeshStandardMaterial) {
        materials.push({
          material: materialClone,
          emissive: materialClone.emissive.clone(),
          intensity: materialClone.emissiveIntensity,
        })
      }
      return materialClone
    }

    child.material = Array.isArray(child.material)
      ? child.material.map(cloneMaterial)
      : cloneMaterial(child.material)
  })

  clone.updateMatrixWorld(true)
  const sourceBounds = new THREE.Box3().setFromObject(clone)
  if (sourceBounds.isEmpty()) {
    throw new Error(`No visible model geometry remains after cleanup: ${sourceName}`)
  }

  const sourceSize = sourceBounds.getSize(new THREE.Vector3())
  const maxDimension = Math.max(sourceSize.x, sourceSize.y, sourceSize.z)
  if (maxDimension <= 0) {
    throw new Error(`Model has invalid dimensions: ${sourceName}`)
  }

  const scale = targetSize / maxDimension
  const center = sourceBounds.getCenter(new THREE.Vector3())
  const normalized = new THREE.Group()
  normalized.add(clone)
  normalized.scale.setScalar(scale)
  normalized.position.set(-center.x * scale, -sourceBounds.min.y * scale, -center.z * scale)
  normalized.updateMatrixWorld(true)

  const bounds = new THREE.Box3().setFromObject(normalized)
  return {
    object: normalized,
    size: bounds.getSize(new THREE.Vector3()),
    bounds,
    materials,
  }
}

function ModelInstance({
  source,
  sourceName,
  targetSize,
  anchor,
  position,
  rotation,
  hovered,
  buryDepth = 0,
  grounded = true,
  groundingOffsets,
  preparedModel,
}: ModelInstanceProps) {
  const prepared = useMemo(
    () => preparedModel ?? prepareModel(source, sourceName, targetSize),
    [preparedModel, source, sourceName, targetSize],
  )

  useEffect(() => {
    prepared.materials.forEach(({ material, emissive, intensity }) => {
      material.emissive.copy(emissive).lerp(hoverEmissive, hovered ? 0.42 : 0)
      material.emissiveIntensity = intensity + (hovered ? 0.3 : 0)
    })
  }, [hovered, prepared])

  const y = grounded
    ? getModelPlacementY(anchor, position, prepared.size, rotation, buryDepth, groundingOffsets)
    : position[1]

  return (
    <group position={[position[0], y, position[2]]} rotation={rotation}>
      <primitive object={prepared.object} dispose={null} />
    </group>
  )
}

interface InteractiveClusterProps {
  section: SeabedSection
  position: Anchor
  badgeTitle: string
  badgeSubtitle: string
  badgeY: number
  badgePosition?: [number, number, number]
  onSelectSection: (section: SeabedSection) => void
  children: (hovered: boolean) => ReactNode
}

function InteractiveCluster({
  section,
  position,
  badgeTitle,
  badgeSubtitle,
  badgeY,
  badgePosition,
  onSelectSection,
  children,
}: InteractiveClusterProps) {
  const [hovered, setHovered] = useState(false)

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    document.body.style.cursor = 'pointer'
    setHovered(true)
  }

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    document.body.style.cursor = 'default'
    setHovered(false)
  }

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelectSection(section)
  }

  return (
    <group
      position={[position.x, position.y, position.z]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {children(hovered)}
      {hovered && (
        <Html position={badgePosition ?? [0, badgeY, 0]} center distanceFactor={7} className="fish-html">
          <div className="fish-badge">
            <strong>{badgeTitle}</strong>
            <span>· {badgeSubtitle}</span>
          </div>
        </Html>
      )}
    </group>
  )
}

export function SeabedInteractiveProps({ onSelectSection }: SeabedInteractivePropsProps) {
  const ovni = useGLTF(MODEL_URLS.ovni).scene
  const skull = useGLTF(MODEL_URLS.skull).scene
  const femur = useGLTF(MODEL_URLS.femur).scene
  const column = useGLTF(MODEL_URLS.column).scene
  const scroll = useGLTF(MODEL_URLS.scroll).scene

  const ovniAnchor = SEABED_PROP_ANCHORS[0]
  const remainsAnchor = SEABED_PROP_ANCHORS[2]
  const columnAnchor = useMemo(() => {
    const x = 2.35
    const z = -0.65
    return { x, y: getSeabedHeightAt(x, z), z }
  }, [])
  const crashedRotation: [number, number, number] = [
    22 * THREE.MathUtils.DEG2RAD,
    0,
    21 * THREE.MathUtils.DEG2RAD,
  ]
  const columnRotation: [number, number, number] = [
    Math.PI / 2 - 7 * THREE.MathUtils.DEG2RAD,
    0,
    34 * THREE.MathUtils.DEG2RAD,
  ]
  const boneRotations: [number, number, number][] = [
    [Math.PI / 2, 0, -1.18],
    [Math.PI / 2, 0, 1.15],
  ]
  const ovniModel = useMemo(() => prepareModel(ovni, 'ovni_low_poly.glb', 1.6), [ovni])
  const skullModel = useMemo(() => prepareModel(skull, 'alien_skull.glb', 0.28), [skull])
  const columnModel = useMemo(() => prepareModel(column, 'column.glb', 2.15, true), [column])
  const scrollModel = useMemo(() => prepareModel(scroll, 'scroll.glb', 0.58, true), [scroll])
  const ovniVerticalBounds = getRotatedVerticalBounds(ovniModel.size, crashedRotation)
  const ovniHeight = ovniVerticalBounds.maximum - ovniVerticalBounds.minimum
  const ovniBurial = ovniHeight * 0.53
  const ovniLift = 0.19
  const ovniBadgeY = ovniHeight - ovniBurial + ovniLift + 0.1
  const columnVerticalBounds = getRotatedVerticalBounds(columnModel.size, columnRotation)
  const columnBurial = (columnVerticalBounds.maximum - columnVerticalBounds.minimum) * 0.38
  const columnY = getModelPlacementY(columnAnchor, [0, 0, 0], columnModel.size, columnRotation, columnBurial)
  const columnLocalBounds = useMemo(
    () => new THREE.Box3().setFromObject(columnModel.object),
    [columnModel],
  )
  // The GLB's open mouth is at the positive end of its local Y axis.
  const columnMouthY = columnLocalBounds.max.y
  const scrollLength = scrollModel.size.y
  const scrollDiagonal = 14 * THREE.MathUtils.DEG2RAD
  const scrollPosition = {
    x: 0,
    y: columnMouthY - scrollLength * 0.12,
    z: 0.01,
  }
  const scrollBadgeOffset = new THREE.Vector3(0, scrollLength * 0.31, 0)
    .applyEuler(new THREE.Euler(0, 0, scrollDiagonal))
    .add(
      new THREE.Vector3(0, 0.16, 0)
        .applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...columnRotation)).invert()),
    )
  const scrollBadgePosition: [number, number, number] = [
    scrollBadgeOffset.x,
    scrollBadgeOffset.y,
    scrollBadgeOffset.z,
  ]
  const femurGroundingOffsets: [number, number][][] = boneRotations.map((rotation) => {
    const farEnd = new THREE.Vector3(0, 0.52, 0).applyEuler(new THREE.Euler(...rotation))
    return [[0, 0], [farEnd.x, farEnd.z]]
  })

  return (
    <>
      <InteractiveCluster
        section="hardSkills"
        position={ovniAnchor}
        badgeTitle="Hard Skills"
        badgeSubtitle="Tecnología Alienígena"
        badgeY={ovniBadgeY}
        onSelectSection={onSelectSection}
      >
        {(hovered) => (
          <>
            <ModelInstance
              source={ovni}
              sourceName="ovni_low_poly.glb"
              targetSize={1.6}
              anchor={ovniAnchor}
              position={[0, ovniLift, 0]}
              rotation={crashedRotation}
              hovered={hovered}
              buryDepth={ovniBurial}
              preparedModel={ovniModel}
            />
            <pointLight position={[0, 0.38, 0]} color="#62ffe0" intensity={hovered ? 2.2 : 0.8} distance={2.2} />
          </>
        )}
      </InteractiveCluster>

      <InteractiveCluster
        section="softSkills"
        position={remainsAnchor}
        badgeTitle="Soft Skills"
        badgeSubtitle="Bitácora del Piloto"
        badgeY={0.43}
        onSelectSection={onSelectSection}
      >
        {(hovered) => (
          <>
            <ModelInstance
              source={skull}
              sourceName="alien_skull.glb"
              targetSize={0.28}
              anchor={remainsAnchor}
              position={[0, 0, 0]}
              rotation={[-0.14, 0.2, -0.18]}
              hovered={hovered}
              buryDepth={skullModel.size.y * 0.35}
              preparedModel={skullModel}
            />
            <ModelInstance
              source={femur}
              sourceName="femur.glb"
              targetSize={0.52}
              anchor={remainsAnchor}
              position={[0.37, 0, -0.14]}
              rotation={boneRotations[0]}
              hovered={hovered}
              groundingOffsets={femurGroundingOffsets[0]}
            />
            <ModelInstance
              source={femur}
              sourceName="femur.glb"
              targetSize={0.52}
              anchor={remainsAnchor}
              position={[-0.4, 0, -0.18]}
              rotation={boneRotations[1]}
              hovered={hovered}
              groundingOffsets={femurGroundingOffsets[1]}
            />
            <pointLight position={[0, 0.3, 0.2]} color="#68eacb" intensity={hovered ? 1.2 : 0.3} distance={1.6} />
          </>
        )}
      </InteractiveCluster>

      <group
        position={[columnAnchor.x, columnAnchor.y + columnY, columnAnchor.z]}
        rotation={columnRotation}
      >
        <primitive object={columnModel.object} dispose={null} />
        <InteractiveCluster
          section="contact"
          position={scrollPosition}
          badgeTitle="Contacto"
          badgeSubtitle="Pergamino Ancestral"
          badgeY={0}
          badgePosition={scrollBadgePosition}
          onSelectSection={onSelectSection}
        >
          {(hovered) => (
            <>
              <group rotation={[0, 0, scrollDiagonal]}>
                <ModelInstance
                  source={scroll}
                  sourceName="scroll.glb"
                  targetSize={0.58}
                  anchor={columnAnchor}
                  position={[0, -scrollModel.size.y / 2, 0]}
                  rotation={[0, 0, 0]}
                  hovered={hovered}
                  grounded={false}
                  preparedModel={scrollModel}
                />
                <mesh>
                  <boxGeometry args={[
                    Math.max(scrollModel.size.x * 2.4, 0.16),
                    scrollModel.size.y,
                    Math.max(scrollModel.size.z * 2.4, 0.16),
                  ]} />
                  <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
                </mesh>
              </group>
            </>
          )}
        </InteractiveCluster>
        <pointLight
          position={[0, columnMouthY + 0.16, -0.18]}
          color="#fbbf24"
          intensity={2.4}
          distance={1.8}
          decay={2}
        />
      </group>
    </>
  )
}
