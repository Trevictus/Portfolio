import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

interface CreatureProps {
  hovered: boolean
  fishColor: string
}

export function AbyssalBlobFish({ hovered, fishColor }: CreatureProps) {
  const leftFin = useRef<THREE.Mesh>(null)
  const rightFin = useRef<THREE.Mesh>(null)
  const mouth = useRef<THREE.Mesh>(null)

  const skinTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 512
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#080d18'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 210; i++) {
      const x = Math.random() * 512
      const y = Math.random() * 512
      const r = 2 + Math.random() * 15
      ctx.fillStyle = Math.random() > 0.45 ? 'rgba(102,126,90,.20)' : 'rgba(183,176,94,.13)'
      ctx.beginPath()
      ctx.ellipse(x, y, r * 1.8, r, Math.random() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.colorSpace = THREE.SRGBColorSpace
    texture.repeat.set(2, 1)
    return texture
  }, [])

  useEffect(() => () => skinTexture.dispose(), [skinTexture])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (leftFin.current) leftFin.current.rotation.z = -0.55 + Math.sin(t * 5.2) * 0.2
    if (rightFin.current) rightFin.current.rotation.z = -0.55 - Math.sin(t * 5.2) * 0.2
    if (mouth.current) mouth.current.scale.y = 0.78 + (0.22 + Math.sin(t * 1.25) * 0.08)
  })

  return (
    <group>
      <mesh scale={[1, 0.78, 0.68]} position={[0, 0, 0]}>
        <sphereGeometry args={[0.88, 48, 32]} />
        <meshPhysicalMaterial
          map={skinTexture}
          color="#101722"
          emissive="#07130f"
          emissiveIntensity={0.24}
          roughness={0.25}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </mesh>
      <mesh position={[0.72, 0.5, 0.34]} scale={[0.32, 0.38, 0.34]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshPhysicalMaterial map={skinTexture} color="#111923" roughness={0.24} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh position={[0.72, 0.5, -0.34]} scale={[0.32, 0.38, 0.34]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshPhysicalMaterial map={skinTexture} color="#111923" roughness={0.24} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      {[-0.44, 0.44].map((z) => (
        <group key={z} position={[0.78, 0.22, z]}>
          <mesh scale={[0.22, 0.19, 0.1]}>
            <sphereGeometry args={[1, 20, 12]} />
            <meshPhysicalMaterial color="#02040a" roughness={0.12} clearcoat={1} clearcoatRoughness={0.04} />
          </mesh>
          <mesh position={[0.04, 0.02, z > 0 ? 0.12 : -0.12]}>
            <sphereGeometry args={[0.035, 10, 8]} />
            <meshBasicMaterial color="#c0d09a" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[-0.48, 0.48].map((z) => (
        <mesh key={z} position={[0.82, 0.5, z]} scale={[0.42, 0.08, 0.28]} rotation={[0, z > 0 ? -0.18 : 0.18, 0]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshPhysicalMaterial map={skinTexture} color="#1b2327" roughness={0.22} clearcoat={0.8} />
        </mesh>
      ))}
      <mesh ref={mouth} position={[1.02, -0.14, 0]} scale={[0.18, 0.2, 0.28]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color="#030306" />
      </mesh>
      <mesh ref={leftFin} position={[-0.05, -0.38, 0.62]} rotation={[0.3, -0.2, -0.55]} scale={[0.16, 0.42, 0.09]}>
        <sphereGeometry args={[1, 18, 10]} />
        <meshPhysicalMaterial color="#263a37" emissive={fishColor} emissiveIntensity={hovered ? 0.32 : 0.12} roughness={0.32} clearcoat={0.8} />
      </mesh>
      <mesh ref={rightFin} position={[-0.05, -0.38, -0.62]} rotation={[-0.3, 0.2, -0.55]} scale={[0.16, 0.42, 0.09]}>
        <sphereGeometry args={[1, 18, 10]} />
        <meshPhysicalMaterial color="#263a37" emissive={fishColor} emissiveIntensity={hovered ? 0.32 : 0.12} roughness={0.32} clearcoat={0.8} />
      </mesh>
      <mesh position={[-0.86, -0.08, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.42, 0.35, 0.12]}>
        <coneGeometry args={[1, 1.2, 12]} />
        <meshPhysicalMaterial color="#1a2528" roughness={0.35} clearcoat={0.7} />
      </mesh>
    </group>
  )
}
