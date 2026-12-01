export interface Service {
  id: string
  title: { en: string; ar: string }
  description: { en: string; ar: string }
  features: { en: string[]; ar: string[] }
  startingPrice: number
  currency: 'USD'
  deliveryDays: number
  icon: string
  popular?: boolean
}

export const services: Service[] = [
  {
    id: 'web-app',
    title: { en: 'Web Application', ar: 'تطبيق ويب' },
    description: {
      en: 'Full-stack web applications built with modern technologies. From MVP to production-grade systems.',
      ar: 'تطبيقات ويب كاملة المكدس مبنية بأحدث التقنيات. من النموذج الأولي إلى الأنظمة الجاهزة للإنتاج.',
    },
    features: {
      en: ['Next.js / React frontend', 'Node.js REST API', 'MongoDB / PostgreSQL', 'CI/CD pipeline', 'Cloud deployment'],
      ar: ['واجهة أمامية Next.js / React', 'واجهة برمجة REST مع Node.js', 'قاعدة بيانات MongoDB / PostgreSQL', 'خط CI/CD', 'نشر سحابي'],
    },
    startingPrice: 1500,
    currency: 'USD',
    deliveryDays: 21,
    icon: 'Monitor',
    popular: true,
  },
  {
    id: 'api-backend',
    title: { en: 'API & Backend', ar: 'الواجهة الخلفية وAPI' },
    description: {
      en: 'Scalable REST or GraphQL APIs with authentication, caching, and comprehensive documentation.',
      ar: 'واجهات برمجية REST أو GraphQL قابلة للتوسع مع المصادقة والتخزين المؤقت والتوثيق الشامل.',
    },
    features: {
      en: ['RESTful or GraphQL API', 'JWT authentication', 'Rate limiting & caching', 'OpenAPI documentation', 'Unit & integration tests'],
      ar: ['واجهة RESTful أو GraphQL', 'مصادقة JWT', 'تحديد المعدل والتخزين المؤقت', 'توثيق OpenAPI', 'اختبارات وحدة وتكامل'],
    },
    startingPrice: 800,
    currency: 'USD',
    deliveryDays: 14,
    icon: 'Server',
  },
  {
    id: 'landing-page',
    title: { en: 'Landing Page', ar: 'صفحة هبوط' },
    description: {
      en: 'High-converting landing pages optimized for performance, SEO, and mobile users.',
      ar: 'صفحات هبوط عالية التحويل محسّنة للأداء وSEO والمستخدمين على الجوال.',
    },
    features: {
      en: ['Pixel-perfect design', 'Core Web Vitals 90+', 'SEO optimized', 'CMS integration', 'Analytics setup'],
      ar: ['تصميم دقيق للبيكسل', 'Core Web Vitals 90+', 'محسّن لـ SEO', 'تكامل CMS', 'إعداد التحليلات'],
    },
    startingPrice: 400,
    currency: 'USD',
    deliveryDays: 7,
    icon: 'Layout',
  },
  {
    id: 'consultation',
    title: { en: 'Technical Consultation', ar: 'استشارة تقنية' },
    description: {
      en: 'Architecture review, code audit, tech stack selection, or roadmap planning for your project.',
      ar: 'مراجعة الهندسة المعمارية، تدقيق الكود، اختيار المكدس التقني، أو تخطيط خارطة الطريق.',
    },
    features: {
      en: ['Architecture review', 'Code audit report', 'Tech stack recommendations', 'Performance audit', 'Security assessment'],
      ar: ['مراجعة الهندسة المعمارية', 'تقرير تدقيق الكود', 'توصيات المكدس التقني', 'تدقيق الأداء', 'تقييم الأمان'],
    },
    startingPrice: 150,
    currency: 'USD',
    deliveryDays: 3,
    icon: 'MessageSquare',
  },
]
