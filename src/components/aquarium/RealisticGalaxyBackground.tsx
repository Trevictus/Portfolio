import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { SeabedSection } from './SeabedInteractiveProps'

interface RealisticGalaxyBackgroundProps {
  onSelectSection: (section: SeabedSection) => void
}

const galaxyVertexShader = `
  varying vec3 vPosition;
  varying vec3 vNormal;

  void main() {
    vPosition = normalize(position);
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const galaxyFragmentShader = `
  uniform float uTime;
  varying vec3 vPosition;

  float hash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p = p * 2.03 + vec3(17.1, 9.2, 13.7);
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    vec3 p = vPosition;
    float drift = uTime * 0.0008;
    vec3 flow = p * 3.2 + vec3(drift, drift * 0.45, -drift * 0.3);

    float band = abs(p.y + p.x * 0.28 - p.z * 0.12);
    float bandMask = 1.0 - smoothstep(0.055, 0.34, band);
    float broad = fbm(flow);
    float detail = fbm(flow * 3.1);
    float clouds = smoothstep(0.36, 0.78, broad * 0.68 + detail * 0.32);

    float dust = smoothstep(0.54, 0.22, fbm(flow * 1.8 + vec3(4.0, 1.0, 7.0)));
    float voidMask = smoothstep(0.58, 0.82, dust);

    vec3 cobalt = vec3(0.025, 0.08, 0.22);
    vec3 violet = vec3(0.25, 0.055, 0.34);
    vec3 magenta = vec3(0.38, 0.08, 0.25);
    vec3 amber = vec3(0.72, 0.38, 0.12);
    vec3 nebula = mix(cobalt, violet, smoothstep(0.22, 0.72, broad));
    nebula = mix(nebula, magenta, smoothstep(0.58, 0.92, detail));

    float core = pow(max(0.0, 1.0 - abs(p.y + p.x * 0.28 - p.z * 0.12) * 4.5), 3.0);
    nebula = mix(nebula, amber, core * smoothstep(0.4, 0.88, detail));

    float stellarDust = smoothstep(0.72, 0.94, hash(floor(p * 900.0)));
    vec3 base = vec3(0.0025, 0.006, 0.018);
    vec3 color = base + nebula * clouds * bandMask * 0.32;
    color *= 1.0 - voidMask * bandMask * 0.72;
    color += vec3(0.42, 0.48, 0.58) * stellarDust * bandMask * clouds * 0.28;

    gl_FragColor = vec4(color, 1.0);
  }
`

const starVertexShader = `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aTemperature;
  varying vec3 vTemperature;
  varying float vTwinkle;
  uniform float uTime;

  void main() {
    vTemperature = aTemperature;
    vTwinkle = 0.78 + 0.22 * sin(uTime * 1.25 + aPhase);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * vTwinkle * (360.0 / max(1.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`

const starFragmentShader = `
  varying vec3 vTemperature;
  varying float vTwinkle;

  void main() {
    vec2 point = gl_PointCoord - vec2(0.5);
    float radius = length(point);
    float disk = 1.0 - smoothstep(0.08, 0.5, radius);
    float core = 1.0 - smoothstep(0.0, 0.12, radius);
    float alpha = disk * vTwinkle;
    gl_FragColor = vec4(vTemperature * (disk * 0.72 + core), alpha);
  }
`

const planetVertexShader = `
  varying vec3 vPlanetNormal;
  varying vec3 vPlanetPosition;

  void main() {
    vPlanetNormal = normalize(normalMatrix * normal);
    vPlanetPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const planetFragmentShader = `
  varying vec3 vPlanetNormal;
  varying vec3 vPlanetPosition;

  void main() {
    float latitude = vPlanetPosition.y / 2.15;
    float bands = sin(latitude * 21.0 + sin(vPlanetPosition.x * 2.0) * 1.2);
    float fineBands = sin(latitude * 48.0 + vPlanetPosition.x * 1.8) * 0.12;
    vec3 night = vec3(0.018, 0.025, 0.065);
    vec3 day = mix(vec3(0.22, 0.34, 0.62), vec3(0.58, 0.48, 0.72), smoothstep(-0.7, 0.8, bands + fineBands));

    vec3 lightDirection = normalize(vec3(-0.7, 0.35, 0.65));
    float diffuse = dot(normalize(vPlanetNormal), lightDirection);
    float dayLight = smoothstep(-0.18, 0.48, diffuse);
    float terminator = smoothstep(-0.12, 0.12, diffuse);
    vec3 color = mix(night, day, dayLight);
    color *= 0.72 + terminator * 0.34;
    gl_FragColor = vec4(color, 1.0);
  }
`

function createGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return new THREE.CanvasTexture(canvas)

  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.08, 'rgba(180,220,255,.95)')
  gradient.addColorStop(0.25, 'rgba(112,160,255,.42)')
  gradient.addColorStop(0.52, 'rgba(92,110,255,.12)')
  gradient.addColorStop(1, 'rgba(60,80,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

function seedRandom(seed: number) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0
    return value / 4294967296
  }
}

export function RealisticGalaxyBackground({ onSelectSection }: RealisticGalaxyBackgroundProps) {
  const galaxyRef = useRef<THREE.Mesh>(null)
  const [isPlanetarySignalUnlocked, setIsPlanetarySignalUnlocked] = useState(false)
  const isPointerOverRef = useRef(false)
  const hoverElapsedRef = useRef(0)
  const galaxyMaterial = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: galaxyVertexShader,
    fragmentShader: galaxyFragmentShader,
    uniforms: { uTime: { value: 0 } },
    side: THREE.BackSide,
    depthWrite: false,
  }), [])

  const starData = useMemo(() => {
    const random = seedRandom(74173)
    const count = 5200
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const phases = new Float32Array(count)
    const palettes = [
      new THREE.Color('#a9c9ff'),
      new THREE.Color('#dbe8ff'),
      new THREE.Color('#fff7df'),
      new THREE.Color('#ffd39a'),
      new THREE.Color('#ff9f78'),
    ]

    for (let i = 0; i < count; i++) {
      const radius = 18 + random() * 34
      const theta = random() * Math.PI * 2
      const cosPhi = random() * 2 - 1
      const sinPhi = Math.sqrt(1 - cosPhi * cosPhi)
      positions[i * 3] = radius * sinPhi * Math.cos(theta)
      positions[i * 3 + 1] = radius * cosPhi
      positions[i * 3 + 2] = radius * sinPhi * Math.sin(theta)

      const paletteIndex = random() < 0.26 ? 0 : random() < 0.58 ? 1 : random() < 0.78 ? 2 : random() < 0.92 ? 3 : 4
      const color = palettes[paletteIndex]
      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
      sizes[i] = 0.42 + random() * (random() > 0.96 ? 2.4 : 0.9)
      phases[i] = random() * Math.PI * 2
    }

    return { positions, colors, sizes, phases }
  }, [])

  const starMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: starVertexShader,
    fragmentShader: starFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }), [])

  const planetMaterial = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: planetVertexShader,
    fragmentShader: planetFragmentShader,
  }), [])

  const glowTexture = useMemo(() => createGlowTexture(), [])
  const handlePlanetPointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if (isPointerOverRef.current) return
    isPointerOverRef.current = true
    hoverElapsedRef.current = 0
  }
  const handlePlanetPointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    isPointerOverRef.current = false
    hoverElapsedRef.current = 0
    setIsPlanetarySignalUnlocked(false)
    document.body.style.cursor = 'default'
  }
  const handlePlanetClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelectSection('easterEgg')
  }
  const majorStars = useMemo(() => {
    const random = seedRandom(14039)
    const stars: { position: [number, number, number]; scale: number; color: string }[] = []
    for (let i = 0; i < 26; i++) {
      const radius = 22 + random() * 24
      const theta = random() * Math.PI * 2
      const phi = random() * Math.PI
      stars.push({
        position: [
          radius * Math.sin(phi) * Math.cos(theta),
          radius * Math.cos(phi),
          radius * Math.sin(phi) * Math.sin(theta),
        ],
        scale: 0.55 + random() * 1.05,
        color: i % 5 === 0 ? '#ffc58f' : i % 3 === 0 ? '#8db9ff' : '#fff4d6',
      })
    }
    return stars
  }, [])

  useFrame(({ clock }, delta) => {
    galaxyMaterial.uniforms.uTime.value = clock.elapsedTime
    starMaterial.uniforms.uTime.value = clock.elapsedTime
    if (isPointerOverRef.current && !isPlanetarySignalUnlocked) {
      hoverElapsedRef.current += delta
      if (hoverElapsedRef.current >= 3) {
        setIsPlanetarySignalUnlocked(true)
        document.body.style.cursor = 'pointer'
      }
    }
  })

  return (
    <group>
      <mesh ref={galaxyRef} renderOrder={-10} material={galaxyMaterial}>
        <sphereGeometry args={[62, 64, 32]} />
      </mesh>

      <points renderOrder={-9} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starData.positions, 3]} />
          <bufferAttribute attach="attributes-aTemperature" args={[starData.colors, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[starData.sizes, 1]} />
          <bufferAttribute attach="attributes-aPhase" args={[starData.phases, 1]} />
        </bufferGeometry>
        <primitive object={starMaterial} attach="material" />
      </points>

      {majorStars.map((star, index) => (
        <sprite
          key={index}
          position={star.position}
          scale={[star.scale * 2.2, star.scale * 2.2, 1]}
        >
          <spriteMaterial
            map={glowTexture}
            color={star.color}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}

      <group position={[-15.76, -5.44, -17.95]} rotation={[0.2, -0.48, -0.34]}>
        <mesh material={planetMaterial}>
          <sphereGeometry args={[2.15, 48, 32]} />
        </mesh>
        {isPlanetarySignalUnlocked && (
          <mesh rotation={[Math.PI / 2.6, 0, 0]} renderOrder={1}>
            <ringGeometry args={[2.42, 2.56, 96]} />
            <meshBasicMaterial
              color="#ff9bd8"
              transparent
              opacity={0.82}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        )}
        <mesh rotation={[Math.PI / 2.6, 0, 0]}>
          <ringGeometry args={[2.55, 4.15, 96]} />
          <meshStandardMaterial
            color="#9e9bc1"
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
            roughness={0.8}
            depthWrite={false}
          />
        </mesh>
        <mesh
          onPointerOver={handlePlanetPointerOver}
          onPointerOut={handlePlanetPointerOut}
          onClick={isPlanetarySignalUnlocked ? handlePlanetClick : undefined}
        >
          <sphereGeometry args={[2.15 * 1.15, 24, 16]} />
          <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
        </mesh>
        {isPlanetarySignalUnlocked && (
          <Html position={[0, 2.85, 0]} center distanceFactor={18} className="fish-html">
            <div className="fish-badge">
              <strong>Señal Anómala</strong>
              <span>· ???</span>
            </div>
          </Html>
        )}
      </group>
    </group>
  )
}
