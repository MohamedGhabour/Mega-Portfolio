export interface Skill {
  name: string
  level: number
  category: 'frontend' | 'backend' | 'database' | 'devops' | 'design' | 'other'
  icon?: string
}

export interface SkillCategory {
  id: string
  label: { en: string; ar: string }
  skills: Skill[]
}

export const skillCategories: SkillCategory[] = [
  {
    id: 'frontend',
    label: { en: 'Frontend', ar: 'الواجهة الأمامية' },
    skills: [
      { name: 'TypeScript', level: 95, category: 'frontend' },
      { name: 'React', level: 95, category: 'frontend' },
      { name: 'Next.js', level: 90, category: 'frontend' },
      { name: 'Tailwind CSS', level: 92, category: 'frontend' },
      { name: 'HTML & CSS', level: 98, category: 'frontend' },
      { name: 'Framer Motion', level: 80, category: 'frontend' },
    ],
  },
  {
    id: 'backend',
    label: { en: 'Backend', ar: 'الواجهة الخلفية' },
    skills: [
      { name: 'Node.js', level: 88, category: 'backend' },
      { name: 'Express', level: 88, category: 'backend' },
      { name: 'REST APIs', level: 92, category: 'backend' },
      { name: 'GraphQL', level: 72, category: 'backend' },
      { name: 'WebSockets', level: 78, category: 'backend' },
    ],
  },
  {
    id: 'database',
    label: { en: 'Databases', ar: 'قواعد البيانات' },
    skills: [
      { name: 'MongoDB', level: 88, category: 'database' },
      { name: 'PostgreSQL', level: 80, category: 'database' },
      { name: 'Redis', level: 72, category: 'database' },
      { name: 'Mongoose', level: 88, category: 'database' },
    ],
  },
  {
    id: 'devops',
    label: { en: 'DevOps & Cloud', ar: 'السحابة والبنية التحتية' },
    skills: [
      { name: 'Vercel', level: 90, category: 'devops' },
      { name: 'Docker', level: 75, category: 'devops' },
      { name: 'GitHub Actions', level: 82, category: 'devops' },
      { name: 'Cloudflare', level: 80, category: 'devops' },
      { name: 'Railway', level: 85, category: 'devops' },
    ],
  },
]
