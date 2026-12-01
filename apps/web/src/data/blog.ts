export interface BlogPost {
  slug: string
  title: { en: string; ar: string }
  excerpt: { en: string; ar: string }
  content?: { en: string; ar: string }
  coverImage: string
  tags: string[]
  publishedAt: string
  readingTime: number
  featured: boolean
}

export const blogPosts: BlogPost[] = [
  {
    slug: 'nextjs-15-app-router-deep-dive',
    title: {
      en: 'Next.js 15 App Router: A Deep Dive',
      ar: 'Next.js 15 App Router: تعمق شامل',
    },
    excerpt: {
      en: 'Exploring Server Components, partial prerendering, and the new cache semantics introduced in Next.js 15.',
      ar: 'استكشاف Server Components والتقديم الجزئي المسبق ودلالات الكاش الجديدة في Next.js 15.',
    },
    coverImage: '/images/blog/nextjs-15.jpg',
    tags: ['Next.js', 'React', 'Performance'],
    publishedAt: '2026-11-15',
    readingTime: 8,
    featured: true,
  },
  {
    slug: 'tailwind-v4-css-first-config',
    title: {
      en: 'Tailwind CSS v4: The CSS-First Era',
      ar: 'Tailwind CSS v4: عصر CSS-أولاً',
    },
    excerpt: {
      en: 'How Tailwind CSS v4 rewrites the config story with native CSS custom properties and the new @theme block.',
      ar: 'كيف تُعيد Tailwind CSS v4 كتابة قصة الإعداد بخصائص CSS المخصصة الأصلية وكتلة @theme الجديدة.',
    },
    coverImage: '/images/blog/tailwind-v4.jpg',
    tags: ['Tailwind CSS', 'CSS', 'Frontend'],
    publishedAt: '2026-10-20',
    readingTime: 6,
    featured: true,
  },
  {
    slug: 'building-rtl-aware-design-systems',
    title: {
      en: 'Building RTL-Aware Design Systems',
      ar: 'بناء أنظمة تصميم واعية بـ RTL',
    },
    excerpt: {
      en: 'Practical patterns for designing components that work seamlessly in both LTR and RTL layouts using CSS logical properties.',
      ar: 'أنماط عملية لتصميم مكونات تعمل بسلاسة في تخطيطات LTR وRTL باستخدام الخصائص المنطقية لـ CSS.',
    },
    coverImage: '/images/blog/rtl-design.jpg',
    tags: ['CSS', 'i18n', 'Accessibility', 'Design'],
    publishedAt: '2026-09-05',
    readingTime: 10,
    featured: false,
  },
  {
    slug: 'mongodb-railway-production-setup',
    title: {
      en: 'MongoDB on Railway: Production Setup Guide',
      ar: 'MongoDB على Railway: دليل الإعداد للإنتاج',
    },
    excerpt: {
      en: 'Setting up MongoDB on Railway with private networking, backups, and proper connection pooling for Node.js.',
      ar: 'إعداد MongoDB على Railway مع الشبكات الخاصة والنسخ الاحتياطية وتجميع الاتصالات المناسب لـ Node.js.',
    },
    coverImage: '/images/blog/mongodb-railway.jpg',
    tags: ['MongoDB', 'Railway', 'DevOps'],
    publishedAt: '2026-08-12',
    readingTime: 7,
    featured: false,
  },
]

export function getFeaturedPosts(): BlogPost[] {
  return blogPosts.filter((p) => p.featured)
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return blogPosts.find((p) => p.slug === slug)
}

export function getAllPostSlugs(): string[] {
  return blogPosts.map((p) => p.slug)
}
