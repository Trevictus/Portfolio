import { useCallback, useEffect, useState } from 'react'
import './App.css'
import { AquariumScene } from './components/aquarium/AquariumScene'
import { ClassicView } from './components/ui/ClassicView'
import { DetailModal } from './components/ui/DetailModal'
import { Hud } from './components/ui/Hud'
import { ProjectLegend } from './components/ui/ProjectLegend'
import { QuarantineModal } from './components/ui/QuarantineModal'
import { SeabedSectionModal } from './components/ui/SeabedSectionModal'
import { portfolioData, type Project } from './data/portfolioData'
import type { SeabedSection } from './components/aquarium/SeabedInteractiveProps'

function App() {
  const [classicMode, setClassicMode] = useState(false)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [activeSection, setActiveSection] = useState<SeabedSection | null>(null)
  const [explored, setExplored] = useState<string[]>([])
  const [exploredSections, setExploredSections] = useState<SeabedSection[]>([])

  const selectProject = useCallback((project: Project) => {
    setActiveSection(null)
    setSelectedProject(project)
    setExplored((current) => current.includes(project.id) ? current : [...current, project.id])
  }, [])

  const selectSection = useCallback((section: SeabedSection) => {
    setSelectedProject(null)
    setActiveSection(section)
    setExploredSections((current) => current.includes(section) ? current : [...current, section])
  }, [])
  const toggleClassicMode = useCallback(() => {
    setClassicMode((current) => !current)
  }, [])
  const closeProject = useCallback(() => {
    setSelectedProject(null)
  }, [])

  useEffect(() => {
    if (!selectedProject && !activeSection) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedProject(null)
        setActiveSection(null)
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [selectedProject, activeSection])

  return (
    <div className={classicMode ? 'app classic' : 'app'}>
      <Hud
        profile={portfolioData.profile}
        classicMode={classicMode}
        exploredCount={explored.length + exploredSections.length}
        onToggleMode={toggleClassicMode}
      />
      {classicMode ? (
        <ClassicView
          profile={portfolioData.profile}
          projects={portfolioData.projects}
          hardSkills={portfolioData.hardSkills}
          softSkills={portfolioData.softSkills}
          contact={portfolioData.contact}
          onSelect={selectProject}
        />
      ) : (
        <>
          <AquariumScene
            projects={portfolioData.projects}
            explored={explored}
            onSelect={selectProject}
            onSelectSection={selectSection}
          />
          <ProjectLegend
            projects={portfolioData.projects}
            explored={explored}
            exploredSections={exploredSections}
            onSelect={selectProject}
            onSelectSection={selectSection}
          />
        </>
      )}
      <DetailModal project={selectedProject} onClose={closeProject} />
      <SeabedSectionModal
        section={activeSection}
        onClose={() => setActiveSection(null)}
        data={portfolioData}
      />
      <QuarantineModal />
    </div>
  )
}

export default App
