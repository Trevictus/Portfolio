import { Activity, Code2, Compass, ExternalLink, Mail, Puzzle, Sparkles, UsersRound } from 'lucide-react'
import type { Project } from '../../data/portfolioData'

function getSoftSkillIcon(title: string) {
  switch (title) {
    case 'Curiosidad': return Compass
    case 'Colaboracion': return UsersRound
    case 'Resolucion': return Puzzle
    case 'Creatividad': return Sparkles
    default: return Activity
  }
}

interface ClassicViewProps {
  profile: typeof import('../../data/portfolioData').portfolioData.profile
  projects: Project[]
  hardSkills: typeof import('../../data/portfolioData').portfolioData.hardSkills
  softSkills: typeof import('../../data/portfolioData').portfolioData.softSkills
  contact: typeof import('../../data/portfolioData').portfolioData.contact
  onSelect: (project: Project) => void
}

export function ClassicView({ profile, projects, hardSkills, softSkills, contact, onSelect }: ClassicViewProps) {
  return (
    <main className="classic-view" tabIndex={0} aria-label="Dossier clásico">
      <section className="classic-hero">
        <p className="classic-hero__status">{profile.availability}</p>
        <h1>{profile.name}</h1>
        <h2>{profile.role}</h2>
        <p className="classic-hero__bio">{profile.bio}</p>
        <span className="classic-hero__location">{profile.location}</span>
      </section>
      <section aria-labelledby="classic-projects-title">
        <div className="section-heading"><p>ARCHIVE // PROJECTS</p><h2 id="classic-projects-title">Proyectos</h2></div>
        <div className="classic-project-grid">
          {projects.map((project) => (
            <article key={project.id} className="classic-card" style={{ '--project-accent': project.fishColor } as React.CSSProperties}>
              <div className="classic-card__header">
                <span>SPECIMEN-FILE // TIER {String(project.tier).padStart(2, '0')}</span>
                <span className="classic-card__slashes" aria-hidden="true">///</span>
              </div>
              <button
                className="classic-card__open"
                type="button"
                onClick={() => onSelect(project)}
                aria-label={`Abrir ficha de ${project.title}`}
              >
                <h3>{project.title}</h3>
                <p>{project.tagline}</p>
              </button>
              <p className="classic-card__description">{project.description}</p>
              {project.highlights && (
                <section className="classic-card__highlights" aria-label={`Características principales de ${project.title}`}>
                  <h4>Características principales</h4>
                  <ul className="project-highlights">
                    {project.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                  </ul>
                </section>
              )}
              <div className="tech-list">{project.techStack.map((tech) => <span key={tech}>{tech}</span>)}</div>
              {project.demoCredentials && (
                <p className="project-demo-note">{project.demoCredentials}</p>
              )}
              <div className="classic-card-links">
                <a href={project.liveUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden="true" /> DEPLOY // LIVE</a>
                <a href={project.repoUrl} target="_blank" rel="noreferrer"><Code2 size={14} aria-hidden="true" /> SOURCE // REPO</a>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="skills-section">
        <div>
          <div className="section-heading"><p>CREW-LOG // 02</p><h2>Habilidades blandas</h2></div>
          <div className="soft-grid">
            {softSkills.map((skill) => {
              const Icon = getSoftSkillIcon(skill.title)
              return (
                <article key={skill.title}>
                  <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                  <h3>{skill.title}</h3>
                  <p>{skill.description}</p>
                </article>
              )
            })}
          </div>
        </div>
        <div>
          <div className="section-heading"><p>TECH-CORE // 01</p><h2>Habilidades tecnicas</h2></div>
          {hardSkills.map((category) => (
            <article className="skill-category" key={category.category}>
              <h3>{category.category}</h3>
              {category.skills.map((skill) => {
                const level = Math.max(0, Math.min(100, skill.level))
                const activeSegments = Math.round(level / 10)
                return (
                  <div className="skill-row" key={skill.name}>
                    <span>{skill.name}</span><b>{level}%</b>
                    <div className="skill-meter" role="img" aria-label={`${skill.name}: nivel ${level}%`}>
                      {Array.from({ length: 10 }, (_, index) => (
                        <i className={index < activeSegments ? 'is-charged' : ''} key={index} />
                      ))}
                    </div>
                  </div>
                )
              })}
            </article>
          ))}
        </div>
      </section>
      <section className="classic-contact" aria-labelledby="classic-contact-title">
        <p>ARCHIVE // CONTACT</p>
        <h2 id="classic-contact-title">{contact.message}</h2>
        <a href={`mailto:${contact.email}`}><Mail size={14} aria-hidden="true" /> {contact.email}</a>
      </section>
    </main>
  )
}
