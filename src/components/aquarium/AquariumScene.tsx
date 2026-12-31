import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { memo, Suspense } from 'react'
import type { Project } from '../../data/portfolioData'
import { AquariumTank } from './AquariumTank'
import { AlienFish } from './AlienFish'
import { RealisticGalaxyBackground } from './RealisticGalaxyBackground'
import { SeabedInteractiveProps } from './SeabedInteractiveProps'
import type { SeabedSection } from './SeabedInteractiveProps'

interface AquariumSceneProps {
  projects: Project[]
  explored: string[]
  onSelect: (project: Project) => void
  onSelectSection: (section: SeabedSection) => void
}

const FISH_START_POSITIONS: readonly (readonly [number, number, number])[] = [
  [0.4, 0.55, 0.15],
  [-2.25, -0.1, -0.45],
  [2.2, -0.55, 0.3],
  [-0.75, -1.15, 0.9],
]

export const AquariumScene = memo(function AquariumScene({
  projects,
  explored,
  onSelect,
  onSelectSection,
}: AquariumSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      camera={{ position: [7.2, 5.6, 8.2], fov: 38, near: 0.1, far: 100 }}
      style={{ width: '100vw', height: '100vh' }}
    >
      <fog attach="fog" args={['#080b18', 28, 58]} />
      <ambientLight intensity={0.52} color="#849cff" />
      <hemisphereLight args={['#9bbcff', '#2d1848', 0.72]} />
      <pointLight position={[4, 5, 4]} intensity={52} distance={14} color="#50cfff" />
      <pointLight position={[-5, 2, 2]} intensity={38} distance={13} color="#c45cff" />
      <pointLight position={[0, -1, -4]} intensity={34} distance={12} color="#65b5c8" />
      <directionalLight position={[2, 8, 5]} intensity={1.25} color="#b8cfff" castShadow />
      <directionalLight position={[-7, 3, -5]} intensity={0.75} color="#b658ff" />
      <RealisticGalaxyBackground onSelectSection={onSelectSection} />
      <Suspense fallback={null}>
        <AquariumTank />
        <SeabedInteractiveProps onSelectSection={onSelectSection} />
        {projects.map((project, index) => (
          <AlienFish
            key={project.id}
            project={project}
            position={FISH_START_POSITIONS[index]}
            explored={explored.includes(project.id)}
            onSelect={onSelect}
          />
        ))}
      </Suspense>
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={8}
        maxDistance={14}
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.48}
        target={[0, 0, 0]}
        dampingFactor={0.05}
        rotateSpeed={0.45}
        zoomSpeed={0.6}
      />
    </Canvas>
  )
})
