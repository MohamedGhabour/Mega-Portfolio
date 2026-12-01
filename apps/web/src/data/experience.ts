export interface Experience {
  id: string
  company: { en: string; ar: string }
  role: { en: string; ar: string }
  description: { en: string; ar: string }
  highlights: { en: string[]; ar: string[] }
  startDate: string
  endDate?: string
  current: boolean
  type: 'full-time' | 'contract' | 'freelance' | 'internship'
  location: { en: string; ar: string }
  remote: boolean
}

export const experiences: Experience[] = [
  {
    id: 'freelance-2024',
    company: { en: 'Self-Employed', ar: 'عمل حر' },
    role: { en: 'Senior Full-Stack Developer', ar: 'مطور ويب كامل المكدس — أول' },
    description: {
      en: 'Building premium web applications for clients across e-commerce, SaaS, and media sectors. Specializing in Next.js, Node.js, and cloud-native architectures.',
      ar: 'بناء تطبيقات ويب مميزة للعملاء في قطاعات التجارة الإلكترونية وSaaS والإعلام. متخصص في Next.js وNode.js والبنى السحابية.',
    },
    highlights: {
      en: [
        'Delivered 10+ production web apps with 99.9% uptime SLA',
        'Reduced client infrastructure costs by 40% via serverless migration',
        'Built multilingual platforms serving Arabic and English markets',
        'Implemented full CI/CD pipelines cutting deployment time by 70%',
      ],
      ar: [
        'تسليم أكثر من 10 تطبيقات ويب في الإنتاج باتفاقية مستوى خدمة 99.9%',
        'تخفيض تكاليف بنية تحتية العملاء بنسبة 40% عبر الترحيل إلى serverless',
        'بناء منصات متعددة اللغات تخدم الأسواق العربية والإنجليزية',
      ],
    },
    startDate: '2023-06',
    current: true,
    type: 'freelance',
    location: { en: 'Remote', ar: 'عن بُعد' },
    remote: true,
  },
  {
    id: 'startup-2022',
    company: { en: 'TechFlow Solutions', ar: 'تك فلو سولوشنز' },
    role: { en: 'Full-Stack Developer', ar: 'مطور ويب كامل المكدس' },
    description: {
      en: 'Led frontend development for a B2B SaaS analytics platform. Worked in a cross-functional team of 8 engineers using Agile/Scrum.',
      ar: 'قيادة تطوير الواجهة الأمامية لمنصة تحليلات B2B SaaS. العمل في فريق متعدد الوظائف من 8 مهندسين.',
    },
    highlights: {
      en: [
        'Re-architected legacy React app to Next.js, improving LCP by 65%',
        'Built real-time dashboard with WebSocket and 50+ interactive charts',
        'Mentored 2 junior developers',
        'Introduced TypeScript strict mode across the entire codebase',
      ],
      ar: [
        'إعادة هيكلة تطبيق React القديم إلى Next.js مع تحسين LCP بنسبة 65%',
        'بناء لوحة تحكم فورية مع WebSocket وأكثر من 50 مخطط تفاعلي',
      ],
    },
    startDate: '2022-01',
    endDate: '2023-05',
    current: false,
    type: 'full-time',
    location: { en: 'Cairo, Egypt', ar: 'القاهرة، مصر' },
    remote: false,
  },
]

export function getCurrentExperience(): Experience | undefined {
  return experiences.find((e) => e.current)
}
