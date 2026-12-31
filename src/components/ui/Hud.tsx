import { Code2, Globe2, Mail, Network } from 'lucide-react'
import type { portfolioData } from '../../data/portfolioData'

type Profile = typeof portfolioData.profile

interface HudProps {
  profile: Profile
  classicMode: boolean
  exploredCount: number
  onToggleMode: () => void
}

export function Hud({ profile, classicMode, exploredCount, onToggleMode }: HudProps) {
  return (
    <header className="hud">
      <div className="hud-identity">
        <Globe2 className="hud-identity__globe" size={32} strokeWidth={1.25} aria-hidden="true" />
        <div className="hud-identity__copy">
          <p className="hud-identity__system">BIO-AQUARIUM // SYS-00</p>
          <h1>{profile.name}</h1>
          <p className="hud-identity__role">{profile.role}</p>
        </div>
      </div>
      <div
        className="hud-exploration"
        role="progressbar"
        aria-label="Progreso de exploración"
        aria-valuemin={0}
        aria-valuemax={8}
        aria-valuenow={exploredCount}
        aria-valuetext={`${exploredCount} de 8 elementos descubiertos`}
      >
        <div className="hud-exploration__label">
          <span>EXPLORED //</span>
          <strong>{exploredCount} / 8</strong>
        </div>
        <div className="hud-exploration__meter" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <span className={index < exploredCount ? 'is-active' : ''} key={index} />
          ))}
        </div>
      </div>
      <nav className="hud-controls" aria-label="Enlaces sociales y modo de vista">
        <div className="hud-socials">
          <a href={profile.social.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Code2 size={16} /></a>
          <a href={profile.social.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Network size={16} /></a>
          <a href={`mailto:${profile.social.email}`} aria-label="Email"><Mail size={16} /></a>
        </div>
        <button
          className={`view-toggle${classicMode ? ' is-classic' : ''}`}
          type="button"
          onClick={onToggleMode}
          aria-pressed={classicMode}
          aria-label={`Cambiar a ${classicMode ? 'acuario 3D' : 'archivo 2D'}`}
        >
          <span className={`view-toggle__option${!classicMode ? ' is-active' : ''}`}>AQUARIUM 3D</span>
          <span className={`view-toggle__option${classicMode ? ' is-active' : ''}`}>ARCHIVE 2D</span>
        </button>
      </nav>
    </header>
  )
}
