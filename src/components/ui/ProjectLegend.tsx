import type { Project } from '../../data/portfolioData'
import { Orbit, Radio, ScrollText, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { SeabedSection } from '../aquarium/SeabedInteractiveProps'

interface ProjectLegendProps {
  projects: Project[]
  explored: string[]
  exploredSections: SeabedSection[]
  onSelect: (project: Project) => void
  onSelectSection: (section: SeabedSection) => void
}

const sectionSignals: { id: SeabedSection; label: string; accent: string; icon: LucideIcon }[] = [
  { id: 'hardSkills', label: 'HARD SKILLS', accent: '#22d3ee', icon: Orbit },
  { id: 'softSkills', label: 'SOFT SKILLS', accent: '#34d399', icon: UserRound },
  { id: 'contact', label: 'CONTACTO', accent: '#fbbf24', icon: ScrollText },
  { id: 'easterEgg', label: '???', accent: '#f472b6', icon: Radio },
]

export function ProjectLegend({ projects, explored, exploredSections, onSelect, onSelectSection }: ProjectLegendProps) {
  return (
    <aside className="project-legend" aria-label="Índice de especímenes y radar de anomalías">
      <div className="project-legend__panel">
        <section className="dock-group" aria-label="Proyectos">
          <h2 className="dock-group__heading"><span>SPECIMEN INDEX</span><strong>4 ARCHIVES</strong></h2>
          <div className="legend-list">
            {projects.map((project) => {
              const isExplored = explored.includes(project.id)
              return (
                <button
                  key={project.id}
                  className={`legend-item${isExplored ? ' is-explored' : ''}`}
                  type="button"
                  onClick={() => onSelect(project)}
                  aria-label={`Abrir proyecto ${project.title}, tier ${String(project.tier).padStart(2, '0')}${isExplored ? ', explorado' : ''}`}
                >
                  <span className="legend-item__meta">
                    <span>TIER {String(project.tier).padStart(2, '0')}</span>
                    <span className="legend-item__slashes" aria-hidden="true">///</span>
                  </span>
                  <span className={`legend-item__state${isExplored ? ' is-explored' : ''}`} aria-hidden="true" style={{ color: project.fishColor }} />
                  <span className="legend-item__title">{project.title}</span>
                </button>
              )
            })}
          </div>
        </section>
        <section className="dock-group" aria-label="Secciones del fondo y anomalías">
          <h2 className="dock-group__heading"><span>SEABED ANOMALIES</span><strong>SECTOR RADAR</strong></h2>
          <div className="radar-list">
            {sectionSignals.map(({ id, label, accent, icon: Icon }) => {
              const isDiscovered = exploredSections.includes(id)
              const isLocked = id === 'easterEgg' && !isDiscovered
              const signalState = id === 'easterEgg'
                ? isDiscovered ? '[ ANOMALY // DECODED ]' : '[ SIGNAL // ??? ]'
                : isDiscovered ? '[ LOG // EXPLORED ]' : '[ CHANNEL // OPEN ]'

              return (
                <button
                  key={id}
                  className={`radar-item${isLocked ? ' is-locked' : ''}${isDiscovered ? ' is-decoded' : ''}`}
                  type="button"
                  style={{ color: accent }}
                  onClick={() => onSelectSection(id)}
                  disabled={isLocked}
                  aria-label={isLocked ? 'Señal no decodificada' : `Abrir ${label.toLowerCase()}`}
                >
                  <Icon className="radar-item__icon" size={15} strokeWidth={1.7} aria-hidden="true" />
                  <span className="radar-item__copy">
                    <span className="radar-item__name">{label}</span>
                    <span className="radar-item__state">{signalState}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      </div>
    </aside>
  )
}
