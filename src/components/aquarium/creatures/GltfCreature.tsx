import { Html, useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import * as THREE from 'three'
import { SkeletonUtils } from 'three-stdlib'
import type { ProjectTier } from '../../../data/portfolioData'

interface GltfCreatureProps {
  modelFile: string
  tier: ProjectTier
  modelScale?: number
  modelRotationY?: number
  hovered: boolean
  locomotionSpeedRef?: RefObject<number>
  title: string
  onPointerOver: (event: ThreeEvent<PointerEvent>) => void
  onPointerOut: () => void
  onClick: (event: ThreeEvent<MouseEvent>) => void
  onNormalizedSizeChange?: (size: THREE.Vector3) => void
}

const shadowOrGroundNamePattern = /shadow|ground|floor|plane|disc|base|grid/i

function isShadowOrGroundMesh(child: THREE.Mesh) {
  const meshBox = new THREE.Box3().setFromObject(child)
  const meshSize = meshBox.getSize(new THREE.Vector3())
  const isFlatHorizontal = meshSize.y < Math.max(meshSize.x, meshSize.z) * 0.08
  const materialNames = (Array.isArray(child.material) ? child.material : [child.material])
    .map((material) => material.name)
    .join(' ')
  const nameMatch = shadowOrGroundNamePattern.test(`${child.name} ${materialNames}`)
  return isFlatHorizontal || nameMatch
}

export function GltfCreature({
  modelFile,
  tier,
  modelScale = 1,
  modelRotationY = 0,
  hovered,
  locomotionSpeedRef,
  title,
  onPointerOver,
  onPointerOut,
  onClick,
  onNormalizedSizeChange,
}: GltfCreatureProps) {
  const modelUrl = `${import.meta.env.BASE_URL}${modelFile}`
  const { scene, animations } = useGLTF(modelUrl)
  const group = useRef<THREE.Group>(null)
  const badgeAnchorRef = useRef<THREE.Group>(null)
  const locomotionRootRef = useRef<THREE.Group>(null)
  const badgeAnimatedBox = useMemo(() => new THREE.Box3(), [])
  const badgeCenter = useMemo(() => new THREE.Vector3(), [])
  const badgeTop = useMemo(() => new THREE.Vector3(), [])
  const badgeVisibleHierarchy = useMemo(() => ({ current: null as THREE.Object3D | null }), [])
  const clonedScene = useMemo(() => SkeletonUtils.clone(scene), [scene])
  const swayUniforms = useRef({
    uTime: { value: 0 },
    uSpeed: { value: 1 },
  })
  const tier4SwimUniforms = useRef({
    uTime: { value: 0 },
    uSwimSpeed: { value: 6 },
    uWaveAmp: { value: 0 },
    uBaseWaveAmp: { value: 0 },
  })
  const sanitizedAnimations = useMemo(
    () =>
      animations.map((clip) => new THREE.AnimationClip(
        clip.name,
        clip.duration,
        clip.tracks.filter((track) => !track.name.endsWith('.position')),
      )),
    [animations],
  )
  const { actions, mixer } = useAnimations(sanitizedAnimations, group)
  const targetSize = tier === 1 ? 1.65 : tier === 2 ? 1.20 : tier === 3 ? 0.85 : 0.55

  const normalized = useMemo(() => {
    if (sanitizedAnimations.length > 0) {
      const initialMixer = new THREE.AnimationMixer(clonedScene)
      const initialAction = initialMixer.clipAction(sanitizedAnimations[0])
      initialAction.reset()
      initialAction.play()
      initialMixer.update(0)
      initialMixer.stopAllAction()
    }
    clonedScene.updateMatrixWorld(true)
    const isVisibleInHierarchy = (object: THREE.Object3D) => {
      let current: THREE.Object3D | null = object
      while (current) {
        if (!current.visible) return false
        current = current.parent
      }
      return true
    }
    const isAuxiliaryTransparentMaterial = (material: THREE.Material) =>
      material.transparent === true && material.opacity < 0.35
    const isSolidVisibleMesh = (child: THREE.Mesh) => {
      if (!isVisibleInHierarchy(child) || child.geometry?.attributes?.position?.count <= 0) return false
      if (isShadowOrGroundMesh(child)) return false
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      return materials.some((material) => material.opacity >= 0.35)
        && !materials.some(isAuxiliaryTransparentMaterial)
    }
    const visualBox = new THREE.Box3()
    clonedScene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      if (isShadowOrGroundMesh(child)) {
        child.visible = false
        child.raycast = () => null
        return
      }
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      if (isShadowOrGroundMesh(child)) {
        child.visible = false
        child.raycast = () => null
      }
      const isAuxiliary = !child.visible
        || !isVisibleInHierarchy(child)
        || materials.some(isAuxiliaryTransparentMaterial)
      if (isAuxiliary) {
        child.raycast = () => null
      }
      if (isSolidVisibleMesh(child)) {
        visualBox.expandByObject(child)
      }
    })
    const center = visualBox.getCenter(new THREE.Vector3())
    const size = visualBox.getSize(new THREE.Vector3())
    const maxDimension = Math.max(size.x, size.y, size.z)
    const normalizedScale = maxDimension > 0 ? (targetSize / maxDimension) * modelScale : modelScale
    const normalizedSize = size.clone().multiplyScalar(normalizedScale)
    clonedScene.position.set(-center.x, -center.y, -center.z)
    clonedScene.updateMatrixWorld(true)

    const centeredBox = new THREE.Box3()
    clonedScene.traverse((child) => {
      if (child instanceof THREE.Mesh && isSolidVisibleMesh(child)) {
        centeredBox.expandByObject(child)
      }
    })
    const centeredSize = centeredBox.getSize(new THREE.Vector3())
    const longitudinalAxis = centeredSize.x >= centeredSize.y && centeredSize.x >= centeredSize.z
      ? 'x'
      : centeredSize.z >= centeredSize.x && centeredSize.z >= centeredSize.y
        ? 'z'
        : 'y'
    const axisMin = longitudinalAxis === 'x' ? centeredBox.min.x : longitudinalAxis === 'y' ? centeredBox.min.y : centeredBox.min.z
    const axisMax = longitudinalAxis === 'x' ? centeredBox.max.x : longitudinalAxis === 'y' ? centeredBox.max.y : centeredBox.max.z

    return {
      normalizedScale,
      normalizedSize,
      longitudinalAxis,
      axisMin,
      axisMax,
      axisLength: Math.max(axisMax - axisMin, 0.0001),
    }
  }, [clonedScene, modelScale, sanitizedAnimations, targetSize])

  useEffect(() => {
    onNormalizedSizeChange?.(normalized.normalizedSize.clone())
  }, [normalized, onNormalizedSizeChange])

  useEffect(() => {
    const isFringehead = modelFile.includes('fringehead')
    const needsSway = !isFringehead && animations.length === 0
    if (!needsSway) return

    clonedScene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      const clonedMaterials = materials.map((material) => {
        const customMaterial = material.clone() as THREE.MeshStandardMaterial
        const axisIndex = normalized.longitudinalAxis === 'x' ? 0 : normalized.longitudinalAxis === 'y' ? 1 : 2
        const invertHead = isFringehead && axisIndex === 0
        const lateralAxis = axisIndex === 0 ? 2 : 0
        customMaterial.onBeforeCompile = (shader) => {
          shader.uniforms.uTime = swayUniforms.current.uTime
          shader.uniforms.uMinAxis = { value: normalized.axisMin }
          shader.uniforms.uBodyLength = { value: normalized.axisLength }
          shader.uniforms.uWaveAmp = { value: normalized.axisLength * 0.085 }
          shader.uniforms.uLongAxis = { value: axisIndex }
          shader.uniforms.uInvertHead = { value: invertHead ? 1 : 0 }
          shader.uniforms.uLateralAxis = { value: lateralAxis }
          shader.uniforms.uSpeed = swayUniforms.current.uSpeed

          shader.vertexShader = shader.vertexShader
            .replace(
              '#include <common>',
              `#include <common>
               uniform float uTime;
               uniform float uMinAxis;
               uniform float uBodyLength;
               uniform float uWaveAmp;
               uniform float uLongAxis;
               uniform float uInvertHead;
               uniform float uLateralAxis;
               uniform float uSpeed;`,
            )
            .replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
               float localAxisValue = uLongAxis < 0.5
                 ? transformed.x
                 : (uLongAxis < 1.5 ? transformed.y : transformed.z);
               float progress = uInvertHead > 0.5
                 ? clamp((uMinAxis + uBodyLength - localAxisValue) / uBodyLength, 0.0, 1.0)
                 : clamp((localAxisValue - uMinAxis) / uBodyLength, 0.0, 1.0);
               float frequency = 6.5 + clamp(uSpeed, 0.0, 1.8) * 1.35;
               float wave = sin(uTime * frequency - progress * 7.0) * uWaveAmp * pow(progress, 1.35);
               if (uLateralAxis < 0.5) {
                 transformed.x += wave;
               } else if (uLateralAxis < 1.5) {
                 transformed.y += wave;
               } else {
                 transformed.z += wave;
               }`,
            )
        }
        customMaterial.customProgramCacheKey = () => `fringehead-sway-v3-${tier}-${normalized.longitudinalAxis}`
        customMaterial.needsUpdate = true
        return customMaterial
      })
      child.material = Array.isArray(child.material) ? clonedMaterials : clonedMaterials[0]
    })
  }, [animations.length, clonedScene, modelFile, normalized, tier])

  useEffect(() => {
    if (tier !== 4 && !modelFile.includes('fringehead')) return

    clonedScene.updateMatrixWorld(true)
    const rootInverseWorld = clonedScene.matrixWorld.clone().invert()
    const bounds = new THREE.Box3()
    const rootPosition = new THREE.Vector3()

    clonedScene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      if (isShadowOrGroundMesh(child)) {
        child.visible = false
        child.raycast = () => null
        return
      }
      const position = child.geometry?.attributes?.position
      if (!position) return

      child.updateWorldMatrix(true, false)
      for (let index = 0; index < position.count; index += 1) {
        rootPosition
          .fromBufferAttribute(position as THREE.BufferAttribute, index)
          .applyMatrix4(child.matrixWorld)
          .applyMatrix4(rootInverseWorld)
        bounds.expandByPoint(rootPosition)
      }
    })

    if (bounds.isEmpty()) return
    const minZ = bounds.min.z
    const maxZ = bounds.max.z
    const totalLength = Math.max(maxZ - minZ, 0.0001)
    tier4SwimUniforms.current.uBaseWaveAmp.value = totalLength * 0.14
    tier4SwimUniforms.current.uWaveAmp.value = totalLength * 0.14

    clonedScene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      if (isShadowOrGroundMesh(child)) {
        child.visible = false
        child.raycast = () => null
        return
      }
      const positionAttribute = child.geometry?.attributes?.position
      if (!positionAttribute || positionAttribute.count <= 0) return

      child.updateWorldMatrix(true, false)
      const progressValues = new Float32Array(positionAttribute.count)
      for (let index = 0; index < positionAttribute.count; index += 1) {
        rootPosition
          .fromBufferAttribute(positionAttribute as THREE.BufferAttribute, index)
          .applyMatrix4(child.matrixWorld)
          .applyMatrix4(rootInverseWorld)
        progressValues[index] = THREE.MathUtils.clamp((maxZ - rootPosition.z) / totalLength, 0, 1)
      }
      child.geometry.setAttribute('aSpineProgress', new THREE.Float32BufferAttribute(progressValues, 1))

      const inverseMeshWorld = child.matrixWorld.clone().invert()
      const lateralAxis = new THREE.Vector3(1, 0, 0)
        .transformDirection(clonedScene.matrixWorld)
        .transformDirection(inverseMeshWorld)
        .normalize()

      const materials = Array.isArray(child.material) ? child.material : [child.material]
      const clonedMaterials = materials.map((material) => {
        const customMaterial = material.clone()
        customMaterial.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
          shader.uniforms.uTime = tier4SwimUniforms.current.uTime
          shader.uniforms.uSwimSpeed = tier4SwimUniforms.current.uSwimSpeed
          shader.uniforms.uWaveAmp = tier4SwimUniforms.current.uWaveAmp
          shader.uniforms.uLateralAxis = { value: lateralAxis.clone() }

          shader.vertexShader = shader.vertexShader
            .replace(
              '#include <common>',
              `#include <common>
               attribute float aSpineProgress;
               uniform float uTime;
               uniform float uSwimSpeed;
               uniform float uWaveAmp;
               uniform vec3 uLateralAxis;`,
            )

          const tier4WaveInjection = `
               float bodyMask = pow(smoothstep(0.08, 1.0, aSpineProgress), 1.65);
               float wavePhase = uTime * uSwimSpeed - aSpineProgress * 7.2;
               float tailWhip = sin(wavePhase * 1.18 + 0.35) * 0.16 * bodyMask;
               float lateralWave = (sin(wavePhase) + tailWhip) * uWaveAmp * bodyMask;
               transformed += uLateralAxis * lateralWave;`

          if (shader.vertexShader.includes('#include <skinning_vertex>')) {
            shader.vertexShader = shader.vertexShader.replace(
              '#include <skinning_vertex>',
              `#include <skinning_vertex>${tier4WaveInjection}`,
            )
          } else {
            shader.vertexShader = shader.vertexShader.replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>${tier4WaveInjection}`,
            )
          }
        }
        customMaterial.customProgramCacheKey = () =>
          'tier4-organic-whip-swim-v2'
        customMaterial.needsUpdate = true
        return customMaterial
      })
      child.material = Array.isArray(child.material) ? clonedMaterials : clonedMaterials[0]
    })
  }, [clonedScene, modelFile, tier])

  useEffect(() => {
    if (sanitizedAnimations.length === 0) return

    const activeActions = Object.values(actions).filter(
      (action): action is THREE.AnimationAction => action !== null,
    )

    activeActions.forEach((action) => {
      action.reset()
      action.setLoop(THREE.LoopRepeat, Infinity)
      action.fadeIn(0.5)
      action.play()
    })

    return () => {
      activeActions.forEach((action) => action.fadeOut(0.35))
    }
  }, [actions, sanitizedAnimations])

  useFrame(({ clock }, frameDelta) => {
    const t = clock.elapsedTime
    const dt = Math.min(frameDelta, 0.05)
    mixer?.update(dt)

    clonedScene.updateMatrixWorld(true)
    const recenteredBox = new THREE.Box3()
    const recenterCorner = new THREE.Vector3()
    const recenterWorldBox = new THREE.Box3()
    clonedScene.traverse((child) => {
      if (!(child instanceof THREE.Mesh) || !child.visible || child.geometry?.attributes?.position?.count <= 0) return
      if (isShadowOrGroundMesh(child)) {
        child.visible = false
        child.raycast = () => null
        return
      }
      let visible = true
      let current: THREE.Object3D | null = child
      while (current) {
        if (!current.visible) {
          visible = false
          break
        }
        current = current.parent
      }
      if (!visible) return
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      const solidVisible = materials.some((material) => material.opacity >= 0.35)
        && !materials.some((material) => material.transparent === true && material.opacity < 0.35)
      if (solidVisible) {
        recenterWorldBox.setFromObject(child)
        for (const x of [recenterWorldBox.min.x, recenterWorldBox.max.x]) {
          for (const y of [recenterWorldBox.min.y, recenterWorldBox.max.y]) {
            for (const z of [recenterWorldBox.min.z, recenterWorldBox.max.z]) {
              recenterCorner.set(x, y, z)
              clonedScene.worldToLocal(recenterCorner)
              recenteredBox.expandByPoint(recenterCorner)
            }
          }
        }
      }
    })
    if (!recenteredBox.isEmpty()) {
      const visualCenter = recenteredBox.getCenter(new THREE.Vector3())
      clonedScene.position.set(-visualCenter.x, -visualCenter.y, -visualCenter.z)
      clonedScene.updateMatrixWorld(true)
    }

    const needsSway = animations.length === 0 || modelFile.includes('fringehead')
    if (needsSway) {
      swayUniforms.current.uTime.value = t
      swayUniforms.current.uSpeed.value = locomotionSpeedRef?.current ?? 1
    }

    const isTier4 = tier === 4 || modelFile.includes('fringehead')
    if (isTier4) {
      tier4SwimUniforms.current.uTime.value = t

      const locomotionAmount = THREE.MathUtils.clamp(
        locomotionSpeedRef?.current ?? 0,
        0,
        1,
      )
      const speedActivity = hovered ? 0 : locomotionAmount
      const smoothActivity = THREE.MathUtils.smoothstep(speedActivity, 0, 1)
      tier4SwimUniforms.current.uSwimSpeed.value = THREE.MathUtils.lerp(
        6,
        13.5,
        smoothActivity,
      )
      const baseAmplitude = tier4SwimUniforms.current.uBaseWaveAmp.value
      tier4SwimUniforms.current.uWaveAmp.value = THREE.MathUtils.lerp(
        baseAmplitude * 0.72,
        baseAmplitude * 1.28,
        smoothActivity,
      )
    }

    if (locomotionRootRef.current) {
      if (tier === 1) {
        locomotionRootRef.current.scale.setScalar(normalized.normalizedScale)
        locomotionRootRef.current.rotation.z = THREE.MathUtils.damp(
          locomotionRootRef.current.rotation.z,
          0,
          5,
          dt,
        )
      } else if (tier === 2) {
        locomotionRootRef.current.rotation.z = THREE.MathUtils.damp(
          locomotionRootRef.current.rotation.z,
          Math.sin(t * 0.72) * 0.035,
          2.2,
          dt,
        )
      } else if (tier === 3) {
        locomotionRootRef.current.rotation.z = THREE.MathUtils.damp(
          locomotionRootRef.current.rotation.z,
          Math.sin(t * 7.2) * 0.012,
          5,
          dt,
        )
      } else {
        locomotionRootRef.current.rotation.z = THREE.MathUtils.damp(
          locomotionRootRef.current.rotation.z,
          0,
          5,
          dt,
        )
        locomotionRootRef.current.rotation.y = THREE.MathUtils.damp(
          locomotionRootRef.current.rotation.y,
          Math.sin(t * tier4SwimUniforms.current.uSwimSpeed.value) * 0.075,
          3.8,
          dt,
        )
      }
    }

    if (badgeAnchorRef.current && group.current) {
      badgeAnimatedBox.makeEmpty()
      clonedScene.traverse((child) => {
        if (!(child instanceof THREE.Mesh) || child.geometry?.attributes?.position?.count <= 0) return
        if (isShadowOrGroundMesh(child)) {
          child.visible = false
          child.raycast = () => null
          return
        }
        badgeVisibleHierarchy.current = child
        let isVisible = true
        while (badgeVisibleHierarchy.current) {
          if (!badgeVisibleHierarchy.current.visible) {
            isVisible = false
            break
          }
          badgeVisibleHierarchy.current = badgeVisibleHierarchy.current.parent
        }
        const materials = Array.isArray(child.material) ? child.material : [child.material]
        const isSolidVisible = isVisible
          && materials.some((material) => material.opacity >= 0.35)
          && !materials.some((material) => material.transparent === true && material.opacity < 0.35)
        if (isSolidVisible) {
          badgeAnimatedBox.expandByObject(child)
        }
      })
      if (!badgeAnimatedBox.isEmpty()) {
        badgeAnimatedBox.getCenter(badgeCenter)
        badgeTop.set(badgeCenter.x, badgeAnimatedBox.max.y + 0.05, badgeCenter.z)
        group.current.updateWorldMatrix(true, false)
        badgeAnchorRef.current.position.copy(group.current.worldToLocal(badgeTop))
      }
    }

    clonedScene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      materials.forEach((material) => {
        const standard = material as THREE.MeshStandardMaterial
        if ('emissiveIntensity' in standard) {
          standard.emissiveIntensity = THREE.MathUtils.lerp(
            standard.emissiveIntensity,
            hovered ? Math.max(standard.emissiveIntensity, 0.28) : 0.1,
            0.08,
          )
        }
      })
    })
  })

  return (
    <group
      ref={group}
      rotation={[0, modelRotationY, 0]}
      onPointerOver={(event) => {
        event.stopPropagation()
        onPointerOver(event)
      }}
      onPointerOut={(event) => {
        event.stopPropagation()
        onPointerOut()
      }}
      onClick={(event) => {
        event.stopPropagation()
        onClick(event)
      }}
    >
      <group ref={locomotionRootRef} scale={normalized.normalizedScale}>
        <primitive object={clonedScene} />
      </group>
      {hovered && (
        <group ref={badgeAnchorRef}>
          <Html center distanceFactor={7} className="fish-html">
            <div className="fish-badge">
              <strong>{title}</strong>
              <span>Tier {tier}</span>
            </div>
          </Html>
        </group>
      )}
    </group>
  )
}
