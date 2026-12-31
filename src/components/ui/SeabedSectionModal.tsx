import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import {
  Activity,
  Archive,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Radio,
  Send,
  X,
} from 'lucide-react'
import type { SeabedSection } from '../aquarium/SeabedInteractiveProps'
import { portfolioData } from '../../data/portfolioData'

interface SeabedSectionModalProps {
  section: SeabedSection | null
  onClose: () => void
  data: typeof portfolioData
}

interface SectionHeader {
  system: string
  title: string
  telemetry: string
  icon: typeof Globe
}

const sectionHeaders: Record<SeabedSection, SectionHeader> = {
  hardSkills: {
    system: 'SYS // 01',
    title: 'TECH-CORE // 01 · HARD SKILLS',
    telemetry: 'NÚCLEO TÉCNICO · ESTADO OPERATIVO',
    icon: Globe,
  },
  softSkills: {
    system: 'CREW-LOG // 02',
    title: 'PILOT-LOG // 02 · SOFT SKILLS',
    telemetry: 'BITÁCORA DE TRIPULACIÓN · REGISTROS ACTIVOS',
    icon: Activity,
  },
  contact: {
    system: 'ARCHIVE // 03',
    title: 'DECODED-SCROLL // 03 · CONTACTO',
    telemetry: 'CANAL DE ENLACE · TRANSMISIÓN DISPONIBLE',
    icon: Archive,
  },
  easterEgg: {
    system: 'ANOMALY // 04',
    title: 'SUBSPACE-SIGNAL // 04 · TRANSMISIÓN INTERCEPTADA',
    telemetry: 'SEÑAL NO CATALOGADA · ORIGEN DESCONOCIDO',
    icon: Radio,
  },
}

type CopyFeedback = { value: string; status: 'ok' | 'error' }

export function SeabedSectionModal({ section, onClose, data }: SeabedSectionModalProps) {
  const [renderedSection, setRenderedSection] = useState(section)
  const [isOpen, setIsOpen] = useState(Boolean(section))
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null)
  const [draftPrepared, setDraftPrepared] = useState(false)
  const [videoUnavailable, setVideoUnavailable] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const currentSection = section ?? renderedSection
  const header = currentSection ? sectionHeaders[currentSection] : null
  const HeaderIcon = header?.icon

  useEffect(() => {
    let frame = 0
    let timeout = 0

    if (section) {
      document.body.style.cursor = 'default'
      frame = window.requestAnimationFrame(() => {
        setRenderedSection(section)
        setCopyFeedback(null)
        setDraftPrepared(false)
        setIsOpen(true)
      })
    } else if (renderedSection) {
      frame = window.requestAnimationFrame(() => setIsOpen(false))
      timeout = window.setTimeout(() => setRenderedSection(null), 240)
    }

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timeout)
      if (!section) document.body.style.cursor = 'default'
    }
  }, [section, renderedSection])

  useEffect(() => {
    if (!isOpen) return
    const activeElement = document.activeElement
    previousFocusRef.current = activeElement instanceof HTMLElement ? activeElement : null
    closeButtonRef.current?.focus()

    return () => previousFocusRef.current?.focus()
  }, [isOpen])

  if (!renderedSection || !header || !HeaderIcon) return null

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopyFeedback({ value, status: 'ok' })
    } catch (error) {
      console.error('No se pudo copiar el dato de contacto.', error)
      setCopyFeedback({ value, status: 'error' })
    }
  }

  const handleContactSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '').trim()
    const email = String(formData.get('email') ?? '').trim()
    const message = String(formData.get('message') ?? '').trim()
    const subject = encodeURIComponent(`Contacto desde el portfolio: ${name}`)
    const body = encodeURIComponent(`${message}\n\nDe: ${name}\nEmail: ${email}`)

    setDraftPrepared(true)
    window.location.href = `mailto:${data.contact.email}?subject=${subject}&body=${body}`
  }

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') return
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), video[controls]',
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

  const renderCopyButton = (value: string, label: string) => {
    const feedback = copyFeedback?.value === value ? copyFeedback.status : null
    return (
      <button
        className="contact-card__action"
        type="button"
        onClick={() => void handleCopy(value)}
        aria-label={`Copiar ${label}`}
      >
        {feedback === 'ok' ? <Check size={14} /> : <Copy size={14} />}
        {feedback === 'ok' ? 'OK' : 'COPIAR'}
      </button>
    )
  }

  return (
    <div
      className={`seabed-modal-backdrop${isOpen ? ' is-open' : ''}`}
      data-section={renderedSection}
      role="presentation"
      aria-hidden={!isOpen}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="seabed-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="seabed-modal-title"
        onKeyDown={handleDialogKeyDown}
      >
        <header className="seabed-modal__header">
          <span className="seabed-modal__glyph" aria-hidden="true"><HeaderIcon size={24} strokeWidth={1.5} /></span>
          <div>
            <p className="seabed-modal__system">{header.system}</p>
            <h2 className="seabed-modal__title" id="seabed-modal-title">{header.title}</h2>
            <p className="seabed-modal__telemetry">{header.telemetry}</p>
          </div>
          <span className="seabed-modal__slashes" aria-hidden="true">///</span>
          <button
            ref={closeButtonRef}
            className="seabed-modal__close"
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
          >
            <span>[ ESC · X ]</span><X size={15} aria-hidden="true" />
          </button>
        </header>

        <div className="seabed-modal__body">
          {renderedSection === 'hardSkills' && (
            <section aria-label="Habilidades técnicas">
              <div className="hud-section-heading">
                <h3>Módulos de competencia</h3>
                <p>LECTURA DE SISTEMA // 0–100%</p>
              </div>
              <div className="hard-skill-grid">
                {data.hardSkills.map((category) => (
                  <article className="hard-skill-module" key={category.category}>
                    <h3>{category.category}</h3>
                    {category.skills.map((skill) => {
                      const level = Math.max(0, Math.min(100, skill.level))
                      const activeSegments = Math.round(level / 10)
                      return (
                        <div className="hard-skill-row" key={skill.name}>
                          <div className="hard-skill-row__meta">
                            <span>{skill.name}</span>
                            <span>{level}%</span>
                          </div>
                          <div
                            className="energy-meter"
                            role="img"
                            aria-label={`${skill.name}: nivel ${level}%`}
                          >
                            {Array.from({ length: 10 }, (_, index) => (
                              <span className={index < activeSegments ? 'is-charged' : ''} key={index} />
                            ))}
                          </div>
                          <span className="hard-skill-row__state">
                            {level >= 80 ? 'OPERATIVO' : level >= 60 ? 'EN LÍNEA' : 'EN CALIBRACIÓN'}
                          </span>
                        </div>
                      )
                    })}
                  </article>
                ))}
              </div>
            </section>
          )}

          {renderedSection === 'softSkills' && (
            <section aria-label="Habilidades interpersonales">
              <div className="hud-section-heading">
                <h3>Registros de tripulación</h3>
                <p>PERFIL DE PILOTO // {String(data.softSkills.length).padStart(2, '0')} ENTRADAS</p>
              </div>
              <div className="soft-log">
                {data.softSkills.map((skill, index) => (
                  <article className="soft-log__entry" key={skill.title}>
                    <span className="soft-log__index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="soft-log__indicator" aria-label="Estado activo" role="img" />
                    <div>
                      <h3>{skill.title}</h3>
                      <p>{skill.description}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {renderedSection === 'contact' && (
            <section aria-label="Datos de contacto">
              <p className="contact-intro">{data.contact.message}</p>
              <div className="contact-grid">
                <article className="contact-card">
                  <Mail className="contact-card__icon" size={19} aria-hidden="true" />
                  <div className="contact-card__text">
                    <span className="contact-card__label">Correo directo</span>
                    <span className="contact-card__value"><a href={`mailto:${data.contact.email}`}>{data.contact.email}</a></span>
                  </div>
                  {renderCopyButton(data.contact.email, 'el correo')}
                  {copyFeedback?.value === data.contact.email && (
                    <p className={`contact-feedback${copyFeedback.status === 'error' ? ' is-error' : ''}`} role="status">
                      {copyFeedback.status === 'ok' ? 'COPIADO // OK' : 'ERROR // COPIA NO DISPONIBLE'}
                    </p>
                  )}
                </article>
                <article className="contact-card">
                  <Globe className="contact-card__icon" size={19} aria-hidden="true" />
                  <div className="contact-card__text">
                    <span className="contact-card__label">Repositorio</span>
                    <span className="contact-card__value">
                      <a href={data.contact.links.github} target="_blank" rel="noreferrer">GitHub <ExternalLink size={11} aria-hidden="true" /></a>
                    </span>
                  </div>
                  {renderCopyButton(data.contact.links.github, 'el enlace de GitHub')}
                  {copyFeedback?.value === data.contact.links.github && (
                    <p className={`contact-feedback${copyFeedback.status === 'error' ? ' is-error' : ''}`} role="status">
                      {copyFeedback.status === 'ok' ? 'COPIADO // OK' : 'ERROR // COPIA NO DISPONIBLE'}
                    </p>
                  )}
                </article>
                <article className="contact-card">
                  <ExternalLink className="contact-card__icon" size={19} aria-hidden="true" />
                  <div className="contact-card__text">
                    <span className="contact-card__label">Red profesional</span>
                    <span className="contact-card__value">
                      <a href={data.contact.links.linkedin} target="_blank" rel="noreferrer">LinkedIn <ExternalLink size={11} aria-hidden="true" /></a>
                    </span>
                  </div>
                  {renderCopyButton(data.contact.links.linkedin, 'el enlace de LinkedIn')}
                  {copyFeedback?.value === data.contact.links.linkedin && (
                    <p className={`contact-feedback${copyFeedback.status === 'error' ? ' is-error' : ''}`} role="status">
                      {copyFeedback.status === 'ok' ? 'COPIADO // OK' : 'ERROR // COPIA NO DISPONIBLE'}
                    </p>
                  )}
                </article>
                <article className="contact-card">
                  <MapPin className="contact-card__icon" size={19} aria-hidden="true" />
                  <div className="contact-card__text">
                    <span className="contact-card__label">Ubicación · disponibilidad</span>
                    <span className="contact-card__value" title={`${data.profile.location} · ${data.profile.availability}`}>
                      {data.profile.location} · {data.profile.availability}
                    </span>
                  </div>
                  {renderCopyButton(data.profile.location, 'la ubicación')}
                  {copyFeedback?.value === data.profile.location && (
                    <p className={`contact-feedback${copyFeedback.status === 'error' ? ' is-error' : ''}`} role="status">
                      {copyFeedback.status === 'ok' ? 'COPIADO // OK' : 'ERROR // COPIA NO DISPONIBLE'}
                    </p>
                  )}
                </article>
              </div>

              <div className="contact-terminal">
                <h3 className="contact-terminal__title"><Send size={14} aria-hidden="true" /> TERMINAL DE MENSAJE DIRECTO</h3>
                <form className="contact-form" onSubmit={handleContactSubmit}>
                  <div className="contact-field">
                    <label htmlFor="contact-name">Nombre</label>
                    <input id="contact-name" name="name" autoComplete="name" required maxLength={100} placeholder="Tu nombre" />
                  </div>
                  <div className="contact-field">
                    <label htmlFor="contact-email">Email</label>
                    <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="nombre@dominio.com" />
                  </div>
                  <div className="contact-field contact-field--wide">
                    <label htmlFor="contact-message">Mensaje</label>
                    <textarea id="contact-message" name="message" required maxLength={3000} placeholder="Escribe tu mensaje..." />
                  </div>
                  <button className="contact-form__submit" type="submit"><Send size={15} aria-hidden="true" /> Abrir correo</button>
                  {draftPrepared && (
                    <p className="contact-form__status" role="status">
                      BORRADOR PREPARADO // REVISA Y ENVÍA EL MENSAJE EN TU CLIENTE DE CORREO
                    </p>
                  )}
                </form>
              </div>
            </section>
          )}

          {renderedSection === 'easterEgg' && (
            <section aria-label="Señal interceptada">
              <div className="hud-section-heading">
                <h3>{data.easterEgg.title}</h3>
                <p>PORTADORA LOCAL // MEDIA</p>
              </div>
              <div className="signal-viewer">
                {videoUnavailable ? (
                  <div className="signal-diagnostic" role="status">
                    <Radio className="signal-diagnostic__icon" size={35} strokeWidth={1.3} aria-hidden="true" />
                    <h3>FRECUENCIA BLOQUEADA</h3>
                    <p>ARCHIVO media/easter-egg.mp4 PENDIENTE DE CARGA</p>
                  </div>
                ) : (
                  <video
                    src={`${import.meta.env.BASE_URL}media/easter-egg.mp4`}
                    autoPlay
                    loop
                    playsInline
                    controls
                    onError={() => setVideoUnavailable(true)}
                    aria-label="Reproducción de la transmisión interceptada"
                  />
                )}
              </div>
              <div className="signal-meta">
                <span>SEÑAL // {data.easterEgg.description}</span>
                <span>ESTADO: {videoUnavailable ? 'BLOQUEADA' : 'SINCRONIZANDO'}</span>
              </div>
            </section>
          )}
        </div>
      </section>
    </div>
  )
}
