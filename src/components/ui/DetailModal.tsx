import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { Code2, ExternalLink, X } from 'lucide-react'
import type { Project } from '../../data/portfolioData'

interface DetailModalProps {
  project: Project | null
  onClose: () => void
}

export function DetailModal({ project, onClose }: DetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!project) return
    const activeElement = document.activeElement
    previousFocusRef.current = activeElement instanceof HTMLElement ? activeElement : null
    closeButtonRef.current?.focus()

    return () => previousFocusRef.current?.focus()
  }, [project])

  if (!project) return null

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') return
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], video[controls]',
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (!first || !last) return

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div
      className="modal-backdrop is-open"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <article
        className="detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-title"
        onKeyDown={handleDialogKeyDown}
      >
        <header className="detail-modal__header">
          <div className="detail-modal__heading">
            <p className="detail-modal__tier">SPECIMEN-FILE // TIER {String(project.tier).padStart(2, '0')}</p>
            <h2 className="detail-modal__title" id="project-title">{project.title}</h2>
            <p className="detail-modal__tagline">
              <span className="detail-modal__slashes" aria-hidden="true">///</span>
              {project.tagline}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            className="detail-modal__close"
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha del proyecto"
          >
            <span>[ ESC · X ]</span><X size={14} aria-hidden="true" />
          </button>
        </header>
        <div className="detail-modal__body">
          {project.preview && (
            <img
              className="detail-modal__preview"
              src={project.preview}
              alt={`Vista previa de ${project.title}`}
              loading="lazy"
              decoding="async"
            />
          )}
          <section aria-label="Descripción del proyecto">
            <p className="detail-modal__section-label">MISSION LOG // OVERVIEW</p>
            <p className="detail-modal__description">{project.description}</p>
          </section>
          {project.highlights && (
            <section aria-label="Características principales">
              <p className="detail-modal__section-label">KEY FEATURES</p>
              <ul className="project-highlights">
                {project.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
              </ul>
            </section>
          )}
          <section aria-label="Tecnologías utilizadas">
            <p className="detail-modal__section-label">SYSTEMS // TECH STACK</p>
            <div className="tech-list">
              {project.techStack.map((tech) => <span key={tech}>{tech}</span>)}
            </div>
          </section>
          {project.demoCredentials && (
            <p className="project-demo-note">{project.demoCredentials}</p>
          )}
        </div>
        <footer className="modal-actions">
          <a href={project.liveUrl} target="_blank" rel="noreferrer" className="primary-action">
            <ExternalLink size={15} aria-hidden="true" /> DEPLOY // LIVE
          </a>
          <a href={project.repoUrl} target="_blank" rel="noreferrer">
            <Code2 size={15} aria-hidden="true" /> SOURCE // REPO
          </a>
        </footer>
      </article>
    </div>
  )
}
