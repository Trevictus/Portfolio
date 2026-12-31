export type ProjectTier = 1 | 2 | 3 | 4

export interface Project {
  id: string
  tier: ProjectTier
  title: string
  tagline: string
  description: string
  highlights?: string[]
  demoCredentials?: string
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
      title: 'Trazapiezas',
      tagline: 'PWA Mobile-First · Trazabilidad de stock y API REST',
      description: 'Sistema integral Mobile-First diseñado para resolver el control de inventario y la trazabilidad de recambios en talleres mecánicos (Cazapiezas S.L.). Gestiona el ciclo completo de cada pieza desde su entrada por albarán y ubicación en estanterías con códigos QR hasta su montaje final en un vehículo vinculado por matrícula, bastidor (VIN) y código de motor.',
      highlights: [
        'Trazabilidad total por matrícula (Vehículo ↔ Pieza): historial inmutable de movimientos (STOCK / USED) con operario responsable, VIN, código de motor y exportación de informes técnicos a PDF (jsPDF).',
        'Blindaje transaccional contra stock negativo: validación estricta en servidor que bloquea salidas sin existencias suficientes (HTTP 400), baja lógica y reactivación inteligente de referencias.',
        'Gestión física de almacén con QR: organización por estanterías con generación e impresión de etiquetas QR (62×62 mm) de acceso directo al inventario de cada ubicación.',
        'Seguridad RBAC y experiencia PWA: autenticación JWT con roles diferenciados (ADMIN / MECHANIC), interceptores HTTP y aplicación instalable con Service Worker.',
        'Arquitectura desacoplada y contenerizada: API REST documentada con Swagger UI, integración con API externa TallerGP (con fallback mock) y entorno multi-contenedor Docker Compose.',
      ],
      demoCredentials: 'Demo desplegada en Vercel + Railway · Acceso rol MECHANIC: Usuario "Santi" / Contraseña "_santi_tiene_moto"',
      techStack: ['Angular 21', 'TypeScript', 'Tailwind CSS', 'PWA', 'Node.js', 'Express 5', 'PostgreSQL 15', 'TypeORM', 'Docker', 'JWT', 'Swagger', 'jsPDF'],
      repoUrl: 'https://github.com/Trevictus/trazapiezas',
      liveUrl: 'https://trazapiezas.vercel.app/',
      fishColor: '#55f2ff',
      fishName: 'Medusa Atolla',
      modelFile: 'models/atolla-jellyfish.glb',
      modelScale: 1,
      modelRotationY: 0,
    },
    {
      id: 'void-market',
      tier: 2,
      title: 'Tabletop Mastering',
      tagline: 'Plataforma full-Stack · Gestión de Partidas, grupos y rankings',
      description: 'Plataforma web diseñada para clubes y grupos de juegos de mesa que permite organizar sesiones en un calendario interactivo, gestionar colecciones compartidas integradas con BoardGameGeek (BGG), registrar resultados y consultar rankings globales o por grupo en tiempo real bajo cumplimiento RGPD.',
      highlights: [
        'Integración con BoardGameGeek (BGG): búsqueda e importación de fichas oficiales con caché TTL en MongoDB (más modo mock offline) y creación de juegos personalizados con subida de portadas.',
        'Grupos y colecciones compartidas: creación de clubes con códigos de invitación únicos, gestión de roles (admin, moderador, miembro) y deduplicación automática del catálogo del grupo.',
        'Calendario de partidas y resultados: programación de sesiones, confirmación de asistencia, registro de puntuaciones y cálculo automático de puntos y tasas de victoria.',
        'Rankings globales y por grupo: clasificaciones en tiempo real optimizadas mediante índices compuestos, agregaciones y consultas .lean() en MongoDB.',
        'Seguridad, RGPD y observabilidad: autenticación JWT con bcrypt, Helmet.js, rate limiting, exportación/borrado completo de cuenta RGPD, despliegue Docker + Nginx SSL y monitorización con Prometheus, Grafana, Loki y Sentry.',
      ],
      techStack: ['React 19', 'Vite 7', 'Zustand', 'Node.js', 'Express', 'MongoDB 8', 'Mongoose', 'JWT', 'Docker', 'Nginx', 'Prometheus', 'Grafana', 'Sentry'],
      repoUrl: 'https://github.com/Trevictus/TabletopMastering',
      liveUrl: 'https://tabletopmastering.games/',
      fishColor: '#ff48d7',
      fishName: 'Pez abisal bulboso',
      modelFile: 'models/lumpfish.glb',
      modelScale: 1,
      modelRotationY: 0,
    },
    {
      id: 'pulse-board',
      tier: 3,
      title: 'EducaDino',
      tagline: 'Plataforma educativa full-Stack · Angular 21 + Spring Boot 3.4',
      description: 'Plataforma web educativa diseñada para aprender sobre dinosaurios de forma interactiva. Combina una enciclopedia taxonómica filtrable, tres minijuegos con seguimiento de progreso y subida de nivel en tiempo real, y una tienda educativa con carrito persistente respaldada por una API REST segura en Java 21 y Spring Boot.',
      highlights: [
        'Enciclopedia y taxonomía interactiva: consulta de especies con filtros por período geológico, dieta y orden taxonómico (Saurischia, Ornithischia), curiosidades y sistema de favoritos.',
        'Minijuegos con progreso persistente: tres minijuegos educativos (Dino Food, Jurassic Chronology y Shadow Guess) que registran puntuaciones, tiempo de aprendizaje y subida de nivel del usuario.',
        'Tienda educativa y carrito: catálogo paginado con búsqueda reactiva (debounce), filtros por categoría/precio, precarga mediante Resolvers, carrito persistente por usuario y checkout.',
        'Arquitectura Frontend Angular 21: Standalone Components, gestión de estado con Signals (ProductStore), Guards (CanActivate / CanDeactivate), tema claro/oscuro y metodología CSS ITCSS + BEM.',
        'Backend empresarial Java 21 + Spring Boot: seguridad JWT con roles (ADMIN / USER), documentación OpenAPI/Swagger, Spring Boot Actuator, Docker Compose y tests con JUnit 5, MockMvc y Vitest.',
      ],
      demoCredentials: 'Desplegado en GitHub Pages + Docker · Usuarios demo: "admin" / "admin" (ADMIN) y "dino_fan" / "1234" (USER).',
      techStack: ['Angular 21', 'TypeScript', 'SCSS (ITCSS/BEM)', 'Signals', 'Java 21', 'Spring Boot 3.4', 'Spring Security', 'PostgreSQL 16', 'JWT', 'Docker', 'Swagger', 'JUnit / Vitest'],
      repoUrl: 'https://github.com/Trevictus/EducaDino',
      liveUrl: 'https://trevictus.github.io/EducaDino/',
      fishColor: '#82ff72',
      fishName: 'Mandarín psicodélico',
      modelFile: 'models/mandarin-fish.glb',
      modelScale: 1,
      modelRotationY: 0,
    },
    {
      id: 'tiny-comet',
      tier: 4,
      title: 'Athletic Bugs',
      tagline: 'Web App Mobile-First · Habit tracker gamificado (Vanilla JS + Pixel Art)',
      description: 'Aplicación web mobile-first de seguimiento de hábitos deportivos con estética Pixel Art Retro Gym encapsulada en un simulador de iPhone. Construida sin frameworks ni dependencias externas, gira en torno a Buggy, un avatar modular dibujado con CSS puro que evoluciona visualmente en tiempo real según el entrenamiento registrado y el estado de ánimo.',
      highlights: [
        'Avatar modular Buggy en CSS puro: personaje pixel-art compuesto por cabeza, torso y piernas que escalan, cambian de paleta y animan su postura en tiempo real mediante variables CSS y atributos data-* según la carga física y el estado de ánimo.',
        'Arquitectura reactiva sin frameworks (Pub/Sub): estado centralizado en store.js con clones inmutables, suscripción reactiva de vistas y persistencia defensiva en localStorage.',
        'Sistema de rangos y equilibrio muscular: cálculo dinámico de nivel (Nivel Base, Ritmo Ascendente, Modo Competición y Titan Híbrido) con detección automática de descompensación entre tren superior e inferior.',
        'Estética Pixel Art 16-bit y escena inmersiva: interfaz retro dentro de un shell de iPhone con botones biselados interactivos, bitácora de sesiones y modo escenario a pantalla completa.',
        'Seguridad DOM nativa: renderizado estricto mediante API DOM (textContent / createElement) sin innerHTML para prevenir inyecciones XSS en las notas de entrenamiento.',
      ],
      demoCredentials: 'Arquitectura 100% Vanilla sin build step · Desarrollado en colaboración por Rocío Luque, Francisco Alba, Juan Arias y Víctor Gómez (@Trevictus).',
      techStack: ['HTML5', 'CSS3 (Pixel Art)', 'JavaScript ES6+', 'Pub/Sub State', 'LocalStorage', 'Mobile-First', 'Zero Dependencies'],
      repoUrl: 'https://github.com/Trevictus/proyecto-final---athletic-bugs',
      liveUrl: 'https://trevictus.github.io/proyecto-final---athletic-bugs/',
      fishColor: '#ffb84d',
      fishName: 'Cabeza de flecos',
      modelFile: 'models/fringehead-fish.glb',
      modelScale: 1,
      modelRotationY: 0,
    },
  ] satisfies Project[],
  softSkills: [
    { title: 'Fiabilidad, compromiso y ownership', description: 'Alta responsabilidad sobre cada entregable y compromiso firme con los plazos y la calidad técnica. Capacidad demostrada para sostener la estabilidad del producto y cumplir objetivos críticos incluso ante imprevistos.', icon: '🛡️' },
    { title: 'Adaptabilidad y agilidad técnica', description: 'Versatilidad para integrarme rápidamente en distintos stacks tecnológicos (Angular, React, Spring Boot, Node.js, Three.js) y reajustar prioridades mediante metodologías ágiles (Scrumban) sin comprometer la arquitectura.', icon: '🔄' },
    { title: 'Comunicación efectiva y escucha activa', description: 'Facilidad para traducir necesidades reales de negocio en especificaciones técnicas claras, manteniendo una comunicación fluida con usuarios finales, compañeros de equipo y documentación técnica (Swagger, manuales y ADRs).', icon: '💬' },
    { title: 'Profesionalidad, formalidad y rigor', description: 'Trato formal, respetuoso y estructurado en entornos profesionales. Atención al detalle en estándares de código, seguridad, cumplimiento normativo (RGPD/WCAG) y trazabilidad en el control de versiones.', icon: '📋' },
    { title: 'Trabajo en equipo y colaboración', description: 'Experiencia desarrollando proyectos colaborativos de principio a fin, respetando flujos de trabajo compartidos, revisiones de código y una coordinación constante para alcanzar objetivos comunes.', icon: '🤝' },
    { title: 'Resolución analítica de problemas', description: 'Enfoque metódico y sereno para diagnosticar incidencias en despliegue, red o persistencia, priorizando soluciones escalables y mantenibles frente a parches temporales.', icon: '🧩' },
  ] satisfies SoftSkill[],
  hardSkills: [
    { category: 'Frontend', skills: [{ name: 'Frontend & ecosistema SPA', level: 92 }, { name: 'Gráficos 3D Web & fundamentos Vanilla', level: 76 }] },
    { category: 'Backend', skills: [{ name: 'Backend & arquitectura API REST', level: 88 }, { name: 'Bases de datos & persistencia', level: 85 }] },
    { category: 'DevOps/Tools', skills: [{ name: 'DevOps, contenedores & observabilidad', level: 82 }, { name: 'Seguridad Web, QA & testing', level: 80 }] },
  ] satisfies HardSkillCategory[],
  contact: {
    message: '¿Tienes una idea interesante? Encontré a mi siguiente navegante de galaxias.',
    email: 'victorgomtej@gmail.com',
    links: {
      github: 'https://github.com/Trevictus',
      linkedin: 'https://linkedin.com/in/vigote',
    },
  },
  easterEgg: {
    title: 'Archivo secreto: Sonido de una estrella',
    description: 'Una roca sospechosamente normal que guarda un pequeño misterio intergaláctico.',
    videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
  },
}
