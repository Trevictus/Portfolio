import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

interface CreatureProps {
  hovered: boolean
  fishColor: string
}

export function MandarinFish({ hovered, fishColor }: CreatureProps) {
  const leftFin = useRef<THREE.Mesh>(null)
  const rightFin = useRef<THREE.Mesh>(null)
  const tail = useRef<THREE.Mesh>(null)
  const dorsal = useRef<THREE.Mesh>(null)

  const skinTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#0879ff'
    ctx.fillRect(0, 0, 1024, 1024)

    ctx.lineWidth = 34
    ctx.strokeStyle = '#05070d'
    for (let y = -180; y < 1200; y += 190) {
      ctx.beginPath()
      ctx.moveTo(-80, y)
      ctx.bezierCurveTo(220, y + 170, 520, y - 150, 1100, y + 80)
      ctx.stroke()
    }
    ctx.lineWidth = 12
    ctx.strokeStyle = '#40ffe9'
    for (let y = -150; y < 1200; y += 190) {
      ctx.beginPath()
      ctx.moveTo(-80, y)
      ctx.bezierCurveTo(220, y + 170, 520, y - 150, 1100, y + 80)
      ctx.stroke()
    }

    ctx.fillStyle = '#ff9d14'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(180, 260, 100, 630, 320, 1024)
    ctx.lineTo(620, 1024)
    ctx.bezierCurveTo(520, 720, 700, 290, 520, 0)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#ffe44a'
    for (let i = 0; i < 48; i++) {
      const x = 40 + (i * 83) % 920
      const y = 520 + (i * 137) % 430
      ctx.beginPath()
      ctx.arc(x, y, 4 + (i % 4), 0, Math.PI * 2)
      ctx.fill()
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(1.5, 1)
    return texture
  }, [])

  useEffect(() => () => skinTexture.dispose(), [skinTexture])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (leftFin.current) leftFin.current.rotation.z = -0.45 + Math.sin(t * 9.5) * 0.58
    if (rightFin.current) rightFin.current.rotation.z = 0.45 - Math.sin(t * 9.5) * 0.58
    if (tail.current) tail.current.rotation.y = Math.sin(t * 4.2) * 0.28
    if (dorsal.current) dorsal.current.rotation.z = 0.12 + Math.sin(t * 2.4) * 0.04
  })

  const finMaterial = (
    <meshPhysicalMaterial
      color="#ffb21a"
      emissive={fishColor}
      emissiveIntensity={hovered ? 1.05 : 0.55}
      transparent
      opacity={0.82}
      roughness={0.18}
      transmission={0.18}
      side={THREE.DoubleSide}
    />
  )

  return (
    <group>
      <mesh position={[0, 0, 0]} scale={[0.98, 0.48, 0.38]}>
        <sphereGeometry args={[0.72, 40, 24]} />
        <meshPhysicalMaterial map={skinTexture} roughness={0.18} clearcoat={0.9} clearcoatRoughness={0.06} />
      </mesh>
      <mesh position={[0.72, -0.02, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.42, 0.55, 0.34]}>
        <coneGeometry args={[0.82, 0.9, 20]} />
        <meshPhysicalMaterial map={skinTexture} roughness={0.18} clearcoat={0.9} />
      </mesh>
      <mesh position={[0.98, -0.02, 0]} scale={[0.09, 0.08, 0.08]}>
        <sphereGeometry args={[1, 16, 10]} />
        <meshBasicMaterial color="#ff754d" />
      </mesh>
      {[-0.36, 0.36].map((z) => (
        <group key={z} position={[0.42, 0.28, z]}>
          <mesh scale={[0.18, 0.18, 0.1]}>
            <sphereGeometry args={[1, 20, 12]} />
            <meshPhysicalMaterial color="#c6a260" roughness={0.18} clearcoat={1} />
          </mesh>
          <mesh position={[0.02, 0, z > 0 ? 0.11 : -0.11]} scale={[0.09, 0.09, 0.04]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#171018" />
          </mesh>
          <mesh position={[0.02, 0.01, z > 0 ? 0.16 : -0.16]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshBasicMaterial color="#ff4c4c" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh ref={dorsal} position={[0.05, 0.58, 0]} scale={[0.55, 0.42, 0.08]} rotation={[0, 0, 0.12]}>
        <coneGeometry args={[0.72, 1.25, 3]} />
        {finMaterial}
      </mesh>
      <mesh position={[-0.05, -0.5, 0]} scale={[0.48, 0.25, 0.06]} rotation={[0, 0, -0.12]}>
        <coneGeometry args={[0.55, 1.05, 3]} />
        {finMaterial}
      </mesh>
      <mesh ref={leftFin} position={[-0.05, -0.1, 0.42]} scale={[0.28, 0.48, 0.05]} rotation={[0.15, 0, -0.45]}>
        <coneGeometry args={[0.58, 1.1, 3]} />
        {finMaterial}
      </mesh>
      <mesh ref={rightFin} position={[-0.05, -0.1, -0.42]} scale={[0.28, 0.48, 0.05]} rotation={[-0.15, 0, 0.45]}>
        <coneGeometry args={[0.58, 1.1, 3]} />
        {finMaterial}
      </mesh>
      <mesh position={[-0.28, -0.38, 0]} scale={[0.14, 0.32, 0.08]} rotation={[0, 0, -0.3]}>
        <coneGeometry args={[0.46, 0.85, 3]} />
        {finMaterial}
      </mesh>
      <mesh ref={tail} position={[-0.88, 0, 0]} scale={[0.5, 0.58, 0.09]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.55, 1.25, 3]} />
        {finMaterial}
      </mesh>
      <mesh position={[0.5, 0.02, 0.39]}>
        <sphereGeometry args={[0.055, 10, 8]} />
        <meshBasicMaterial color="#48ffc8" toneMapped={false} />
      </mesh>
    </group>
  )
}
