export type ProjectStatus = 'completed' | 'in-progress' | 'archived'
export type ProjectCategory = 'web' | 'mobile' | 'api' | 'design' | 'other'

export interface Project {
  slug: string
  title: { en: string; ar: string }
  summary: { en: string; ar: string }
  description: { en: string; ar: string }
  image: string
  tags: string[]
  category: ProjectCategory
  status: ProjectStatus
  year: number
  liveUrl?: string
  githubUrl?: string
  featured: boolean
}

export const projects: Project[] = [
  {
    slug: 'mega-portfolio',
    title: { en: 'Mega Portfolio', ar: 'ميجا بورتفوليو' },
    summary: {
      en: 'A premium multilingual personal portfolio built with Next.js 15, featuring dark mode, RTL Arabic support, and a full CMS.',
      ar: 'محفظة شخصية متعددة اللغات مميزة مبنية بـ Next.js 15 مع دعم الوضع الداكن والعربية.',
    },
    description: {
      en: 'A full-stack personal portfolio platform featuring server-side rendering, ISR for blog posts, Auth.js v5 visitor authentication, and a custom admin CMS. Built with a monorepo architecture using pnpm workspaces.',
      ar: 'منصة محفظة شخصية متكاملة تتضمن التصيير من جانب الخادم، وISR للمدونة، ومصادقة الزوار عبر Auth.js v5، ونظام إدارة المحتوى المخصص.',
    },
    image: '/images/projects/mega-portfolio.jpg',
    tags: ['Next.js', 'TypeScript', 'Tailwind CSS', 'MongoDB', 'Auth.js'],
    category: 'web',
    status: 'in-progress',
    year: 2026,
    githubUrl: 'https://github.com/MohamedGhabour/Mega-Portfolio',
    liveUrl: 'https://mohamed-ghabour.info',
    featured: true,
  },
  {
    slug: 'ecommerce-platform',
    title: { en: 'E-Commerce Platform', ar: 'منصة التجارة الإلكترونية' },
    summary: {
      en: 'A scalable e-commerce platform with real-time inventory, Stripe payments, and a multi-vendor marketplace.',
      ar: 'منصة تجارة إلكترونية قابلة للتوسع مع مخزون فوري ومدفوعات Stripe وسوق متعدد البائعين.',
    },
    description: {
      en: 'Built a production-ready e-commerce platform serving thousands of daily transactions. Features include real-time inventory tracking, Stripe payment processing, multi-vendor support, and a React-based admin dashboard.',
      ar: 'بناء منصة تجارة إلكترونية جاهزة للإنتاج تخدم آلاف المعاملات اليومية.',
    },
    image: '/images/projects/ecommerce.jpg',
    tags: ['React', 'Node.js', 'PostgreSQL', 'Stripe', 'Redis'],
    category: 'web',
    status: 'completed',
    year: 2025,
    featured: true,
  },
  {
    slug: 'task-management-api',
    title: { en: 'Task Management API', ar: 'واجهة برمجة إدارة المهام' },
    summary: {
      en: 'A RESTful API for project and task management with real-time collaboration via WebSockets.',
      ar: 'واجهة RESTful لإدارة المشاريع والمهام مع التعاون الفوري عبر WebSockets.',
    },
    description: {
      en: 'Designed and implemented a high-performance REST API handling complex business logic for project management, task assignments, real-time notifications, and team collaboration features.',
      ar: 'تصميم وتنفيذ واجهة REST عالية الأداء لإدارة المشاريع والمهام والتعاون الجماعي.',
    },
    image: '/images/projects/task-api.jpg',
    tags: ['Express', 'TypeScript', 'MongoDB', 'WebSocket', 'JWT'],
    category: 'api',
    status: 'completed',
    year: 2024,
    featured: false,
  },
  {
    slug: 'design-system',
    title: { en: 'Design System', ar: 'نظام التصميم' },
    summary: {
      en: 'A comprehensive design system with 50+ components, dark mode support, and full accessibility compliance.',
      ar: 'نظام تصميم شامل يضم أكثر من 50 مكونًا مع دعم الوضع الداكن وإمكانية الوصول الكاملة.',
    },
    description: {
      en: 'Created a production-grade design system used across multiple projects, featuring consistent theming, RTL support, WCAG 2.1 AA compliance, and comprehensive Storybook documentation.',
      ar: 'إنشاء نظام تصميم احترافي يُستخدم عبر مشاريع متعددة مع دعم RTL والامتثال لـ WCAG 2.1.',
    },
    image: '/images/projects/design-system.jpg',
    tags: ['React', 'Storybook', 'Tailwind CSS', 'Radix UI', 'TypeScript'],
    category: 'design',
    status: 'completed',
    year: 2024,
    featured: true,
  },
]

export function getFeaturedProjects(): Project[] {
  return projects.filter((p) => p.featured)
}

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug)
}

export function getAllProjectSlugs(): string[] {
  return projects.map((p) => p.slug)
}
