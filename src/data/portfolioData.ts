export type ProjectTier = 1 | 2 | 3 | 4

export interface Project {
  id: string
  tier: ProjectTier
  title: string
  tagline: string
  description: string
  techStack: string[]
  preview?: string
  repoUrl: string
  liveUrl: string
  fishColor: string
  fishName: string
  modelFile?: string
  modelScale?: number
  modelRotationY?: number
}

export interface SoftSkill {
  title: string
  description: string
  icon: string
}

export interface HardSkillCategory {
  category: 'Frontend' | 'Backend' | 'DevOps/Tools'
  skills: {
    name: string
    level: number
  }[]
}

export const portfolioData = {
  profile: {
    name: 'Víctor Gómez',
    role: 'Software Developer',
    bio: 'Desarrollo experiencias digitales creativas, robustas y accesibles, para la resolución de problemas, combinando codigo limpio con interfaces impecables.',
    location: 'Cádiz, España',
    availability: 'Disponibilidad inmediata para nuevos proyectos',
    social: {
      github: 'https://github.com/Trevictus',
      linkedin: 'https://linkedin.com/in/vigote',
      email: 'victorgomtej@gmail.com',
    },
  },
  projects: [
    {
      id: 'neon-orbit',
      tier: 1,
      title: 'Pezon Orbit',
      tagline: 'Plataforma inmersiva de visualizacion de datos',
      description: 'Proyecto protagonista construido con una arquitectura escalable, visualizaciones en tiempo real y un sistema de componentes accesible.',
      techStack: ['React', 'TypeScript', 'Three.js', 'Node.js'],
      repoUrl: 'https://github.com/',
      liveUrl: 'https://example.com/',
      fishColor: '#55f2ff',
      fishName: 'Medusa Atolla',
      modelFile: 'models/atolla-jellyfish.glb',
      modelScale: 1,
      modelRotationY: 0,
    },
    {
      id: 'void-market',
      tier: 2,
      title: 'Void Market',
      tagline: 'Marketplace espacial con pagos integrados',
      description: 'Marketplace responsive con catalogo dinamico, gestion de usuarios y experiencia de compra optimizada.',
      techStack: ['Next.js', 'PostgreSQL', 'Stripe', 'Tailwind CSS'],
      repoUrl: 'https://github.com/',
      liveUrl: 'https://example.com/',
      fishColor: '#ff48d7',
      fishName: 'Pez abisal bulboso',
      modelFile: 'models/lumpfish.glb',
      modelScale: 1,
      modelRotationY: 0,
    },
    {
      id: 'pulse-board',
      tier: 3,
      title: 'Pulse Board',
      tagline: 'Panel colaborativo en tiempo real',
      description: 'Aplicacion para equipos con tableros interactivos, sincronizacion instantanea y arquitectura modular.',
      techStack: ['React', 'Firebase', 'Zustand', 'Framer Motion'],
      repoUrl: 'https://github.com/',
      liveUrl: 'https://example.com/',
      fishColor: '#82ff72',
      fishName: 'Mandarín psicodélico',
      modelFile: 'models/mandarin-fish.glb',
      modelScale: 1,
      modelRotationY: 0,
    },
    {
      id: 'tiny-comet',
      tier: 4,
      title: 'Tiny Comet',
      tagline: 'Microproyecto web espacial y ludico',
      description: 'Experimento creativo con animaciones procedurales, pequenos retos interactivos y una interfaz juguetona.',
      techStack: ['JavaScript', 'Canvas', 'Vite', 'CSS'],
      repoUrl: 'https://github.com/',
      liveUrl: 'https://example.com/',
      fishColor: '#ffb84d',
      fishName: 'Cabeza de flecos',
      modelFile: 'models/fringehead-fish.glb',
      modelScale: 1,
      modelRotationY: 0,
    },
  ] satisfies Project[],
  softSkills: [
    { title: 'Curiosidad', description: 'Siempre explorando tecnologias y mejores soluciones.', icon: '🧭' },
    { title: 'Colaboracion', description: 'Comunico ideas con claridad y disfruto construir en equipo.', icon: '🤝' },
    { title: 'Resolucion', description: 'Analizo problemas complejos hasta convertirlos en sistemas simples.', icon: '🧩' },
    { title: 'Creatividad', description: 'Encuentro formas originales de unir funcionalidad y narrativa.', icon: '✨' },
  ] satisfies SoftSkill[],
  hardSkills: [
    { category: 'Frontend', skills: [{ name: 'React / TypeScript', level: 92 }, { name: 'Three.js', level: 82 }, { name: 'CSS / Motion', level: 88 }] },
    { category: 'Backend', skills: [{ name: 'Node.js', level: 84 }, { name: 'PostgreSQL', level: 78 }, { name: 'APIs REST', level: 90 }] },
    { category: 'DevOps/Tools', skills: [{ name: 'Git / GitHub', level: 94 }, { name: 'Docker', level: 72 }, { name: 'CI/CD', level: 76 }] },
  ] satisfies HardSkillCategory[],
  contact: {
    message: '¿Tienes una idea interesante? Encontre mi siguiente navegante de galaxias.',
    email: 'victorgomtej@gmail.com',
    links: {
      github: 'https://github.com/Trevictus',
      linkedin: 'https://linkedin.com/in/vigote',
    },
  },
  easterEgg: {
    title: 'Archivo secreto: Sonido de una estrella',
    description: 'Una roca sospechosamente normal que guarda un pequeno misterio intergalactico.',
    videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
  },
}
