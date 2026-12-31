import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

interface CreatureProps {
  hovered: boolean
  fishColor: string
}

export function AtollaJellyfish({ hovered, fishColor }: CreatureProps) {
  const bell = useRef<THREE.Mesh>(null)
  const ring = useRef<THREE.Mesh>(null)
  const core = useRef<THREE.Mesh>(null)
  const tentacles = useRef<THREE.Group>(null)

  const stripeTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ff9d38'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < 28; i++) {
      ctx.strokeStyle = i % 3 === 0 ? '#ffe7a3' : '#a83f10'
      ctx.lineWidth = i % 3 === 0 ? 5 : 9
      ctx.beginPath()
      ctx.moveTo(i * 19, 0)
      ctx.bezierCurveTo(i * 19 + 70, 170, i * 19 - 55, 350, i * 19 + 25, 512)
      ctx.stroke()
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(3, 1)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])

  const tentacleCurves = useMemo(() => {
    return Array.from({ length: 16 }, (_, index) => {
      const angle = (index / 16) * Math.PI * 2
      const radius = 0.58 + (index % 3) * 0.035
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const length = 0.68 + (index % 5) * 0.08
      return {
        angle,
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(x, -0.22, z),
          new THREE.Vector3(x * 1.06, -0.58 - length * 0.2, z * 1.06),
          new THREE.Vector3(x * 0.82, -0.92 - length * 0.45, z * 0.82),
          new THREE.Vector3(x * 0.72, -1.02 - length * 0.72, z * 0.72),
        ]),
      }
    })
  }, [])

  useEffect(() => () => stripeTexture.dispose(), [stripeTexture])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const pulse = 1 + Math.sin(t * 2.1) * 0.075
    if (bell.current) {
      bell.current.scale.set(pulse, 0.92 + Math.sin(t * 2.1) * 0.08, pulse)
      bell.current.rotation.y = t * 0.08
    }
    if (ring.current) ring.current.scale.setScalar(1 + Math.sin(t * 2.1 + 0.35) * 0.055)
    if (core.current) {
      core.current.scale.setScalar(1 + Math.sin(t * 3.4) * 0.12)
      core.current.rotation.y = -t * 0.18
    }
    if (tentacles.current) {
      tentacles.current.children.forEach((child, index) => {
        child.rotation.z = Math.sin(t * 1.15 + index * 0.68) * 0.09
        child.rotation.x = Math.cos(t * 0.82 + index * 0.42) * 0.055
      })
    }
  })

  return (
    <group>
      <mesh ref={bell} position={[0, 0.08, 0]} scale={[1, 0.92, 1]}>
        <sphereGeometry args={[0.78, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        <meshPhysicalMaterial
          color="#37bfff"
          emissive={hovered ? '#7aeaff' : '#1a79c7'}
          emissiveIntensity={0.72}
          transparent
          opacity={0.78}
          transmission={0.85}
          thickness={0.42}
          roughness={0.1}
          clearcoat={0.65}
          clearcoatRoughness={0.08}
          ior={1.25}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={ring} position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.68, 0.16, 16, 48]} />
        <meshPhysicalMaterial
          map={stripeTexture}
          color="#ff921e"
          emissive="#ff6a16"
          emissiveIntensity={1.25}
          roughness={0.28}
          clearcoat={0.45}
        />
      </mesh>
      {Array.from({ length: 24 }, (_, index) => {
        const angle = (index / 24) * Math.PI * 2
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 0.72, -0.12, Math.sin(angle) * 0.72]}
            scale={[0.16, 0.22, 0.12]}
          >
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial
              map={stripeTexture}
              color="#ff9e32"
              emissive="#ff5910"
              emissiveIntensity={1.05}
              roughness={0.3}
            />
          </mesh>
        )
      })}
      <mesh ref={core} position={[0, -0.02, 0]}>
        <icosahedronGeometry args={[0.25, 2]} />
        <meshPhysicalMaterial
          color="#9b55ff"
          emissive="#28dcff"
          emissiveIntensity={2.4}
          roughness={0.12}
          transmission={0.35}
          clearcoat={1}
          toneMapped={false}
        />
      </mesh>
      <group ref={tentacles}>
        {tentacleCurves.map(({ curve }, index) => (
          <mesh key={index}>
            <tubeGeometry args={[curve, 18, index === 7 ? 0.018 : 0.012, 5, false]} />
            <meshStandardMaterial
              color={index === 7 ? '#fff4a6' : fishColor}
              emissive={index === 7 ? '#ffd86a' : '#24aede'}
              emissiveIntensity={1.15}
              roughness={0.38}
              transparent
              opacity={0.92}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}
