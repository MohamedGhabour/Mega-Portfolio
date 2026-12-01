export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
}

export function generateUniqueSlug(base: string, suffix: number): string {
  const slug = slugify(base)
  return suffix > 0 ? `${slug}-${suffix}` : slug
}
