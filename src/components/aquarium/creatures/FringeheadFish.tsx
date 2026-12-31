import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

interface CreatureProps {
  hovered: boolean
  fishColor: string
}

export function FringeheadFish({ hovered, fishColor }: CreatureProps) {
  const body = useRef<THREE.Group>(null)
  const leftMembrane = useRef<THREE.Mesh>(null)
  const rightMembrane = useRef<THREE.Mesh>(null)
  const teeth = useRef<THREE.Group>(null)

  const skinTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 512
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#6c4936'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 520; i++) {
      const x = (i * 73) % 512
      const y = (i * 137) % 512
      ctx.fillStyle = i % 5 === 0 ? 'rgba(126,151,66,.65)' : i % 3 === 0 ? 'rgba(174,89,55,.7)' : 'rgba(38,44,35,.5)'
      ctx.beginPath()
      ctx.ellipse(x, y, 3 + (i % 7), 2 + (i % 4), i * 0.7, 0, Math.PI * 2)
      ctx.fill()
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(2.5, 1)
    return texture
  }, [])

  useEffect(() => () => skinTexture.dispose(), [skinTexture])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (body.current) body.current.rotation.z = Math.sin(t * 1.8) * 0.14
    const pulse = Math.sin(t * 0.85) > 0.82
    const open = hovered || pulse
    const spread = open ? 1 : 0
    if (leftMembrane.current) {
      leftMembrane.current.position.z = 0.28 + spread * 0.62
      leftMembrane.current.rotation.x = -spread * 0.64
    }
    if (rightMembrane.current) {
      rightMembrane.current.position.z = -0.28 - spread * 0.62
      rightMembrane.current.rotation.x = spread * 0.64
    }
    if (teeth.current) teeth.current.rotation.x = spread * 0.12
  })

  return (
    <group ref={body}>
      <mesh position={[0, 0, 0]} scale={[1.2, 0.38, 0.42]}>
        <sphereGeometry args={[0.72, 40, 20]} />
        <meshPhysicalMaterial map={skinTexture} roughness={0.52} clearcoat={0.28} />
      </mesh>
      <mesh position={[-0.92, -0.1, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.28, 0.58, 0.22]}>
        <coneGeometry args={[0.75, 1.2, 12]} />
        <meshPhysicalMaterial map={skinTexture} roughness={0.55} />
      </mesh>
      <mesh position={[0.58, 0.1, 0]} scale={[0.55, 0.48, 0.44]}>
        <sphereGeometry args={[0.72, 32, 18]} />
        <meshPhysicalMaterial map={skinTexture} roughness={0.5} clearcoat={0.25} />
      </mesh>
      {[-0.38, 0.38].map((z) => (
        <group key={z} position={[0.62, 0.42, z]}>
          <mesh scale={[0.16, 0.16, 0.1]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshPhysicalMaterial color="#9d7e3d" roughness={0.16} clearcoat={1} />
          </mesh>
          <mesh position={[0.02, 0, z > 0 ? 0.1 : -0.1]} scale={[0.09, 0.09, 0.04]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color="#08070a" />
          </mesh>
          {[-0.08, 0, 0.08].map((offset) => (
            <mesh key={offset} position={[0.03, 0.17 + offset, z > 0 ? 0.02 : -0.02]} rotation={[0.2, 0, offset * 2]}>
              <coneGeometry args={[0.035, 0.18, 5]} />
              <meshStandardMaterial color="#beaa68" emissive="#a5e86f" emissiveIntensity={0.18} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[1.02, -0.02, 0]} scale={[0.22, 0.34, 0.32]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color="#3e1261" />
      </mesh>
      <mesh ref={leftMembrane} position={[1.02, -0.02, 0.28]} scale={[0.52, 0.62, 0.08]} rotation={[0, -0.12, 0]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshPhysicalMaterial
          color="#6acb82"
          emissive="#d9ff39"
          emissiveIntensity={0.82}
          roughness={0.25}
          clearcoat={0.35}
          transparent
          opacity={0.88}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={rightMembrane} position={[1.02, -0.02, -0.28]} scale={[0.52, 0.62, 0.08]} rotation={[0, 0.12, 0]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshPhysicalMaterial
          color="#6acb82"
          emissive="#d9ff39"
          emissiveIntensity={0.82}
          roughness={0.25}
          clearcoat={0.35}
          transparent
          opacity={0.88}
          side={THREE.DoubleSide}
        />
      </mesh>
      <group ref={teeth} position={[1.18, -0.08, 0]}>
        {Array.from({ length: 10 }, (_, index) => {
          const z = (index - 4.5) * 0.065
          return (
            <mesh key={index} position={[0.08, 0.22 - Math.abs(index - 4.5) * 0.012, z]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.018, 0.13, 5]} />
              <meshBasicMaterial color="#fffbd7" />
            </mesh>
          )
        })}
      </group>
      {[-0.48, 0.48].map((z) => (
        <mesh key={z} position={[-0.2, -0.28, z]} scale={[0.32, 0.38, 0.08]} rotation={[0.2 * (z > 0 ? 1 : -1), 0, -0.45]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshPhysicalMaterial map={skinTexture} roughness={0.48} clearcoat={0.22} />
        </mesh>
      ))}
      <pointLight position={[1.05, 0, 0]} intensity={hovered ? 2.4 : 0.8} distance={2.2} color={fishColor} />
    </group>
  )
}
