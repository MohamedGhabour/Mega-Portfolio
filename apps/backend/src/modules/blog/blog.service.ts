import { BlogPostModel } from './blog.model'
import { slugify } from '../../shared/utils/slugify'
import { NotFoundError, ConflictError } from '../../shared/errors/app-error'
import { buildPaginatedResponse, skipFromPagination } from '../../shared/utils/pagination'
import type { CreateBlogPostDTO, UpdateBlogPostDTO, BlogQuery } from './blog.dto'

export const blogService = {
  async list(query: BlogQuery, adminView = false) {
    const filter: Record<string, unknown> = { deletedAt: null }
    if (!adminView) filter['status'] = 'published'
    else if (query.status !== undefined) filter['status'] = query.status
    if (query.tag !== undefined) filter['tags'] = query.tag

    const baseQuery = BlogPostModel.find(filter)
    if (!adminView) baseQuery.select('-content')

    const [items, total] = await Promise.all([
      baseQuery
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skipFromPagination(query))
        .limit(query.limit)
        .lean(),
      BlogPostModel.countDocuments(filter),
    ])

    return buildPaginatedResponse(items, total, query)
  },

  async getBySlug(slug: string, adminView = false) {
    const filter: Record<string, unknown> = { slug, deletedAt: null }
    if (!adminView) filter['status'] = 'published'

    const post = await BlogPostModel.findOne(filter).lean()
    if (!post) throw new NotFoundError('Blog post')
    return post
  },

  async getById(id: string) {
    const post = await BlogPostModel.findById(id).lean()
    if (!post) throw new NotFoundError('Blog post')
    return post
  },

  async create(dto: CreateBlogPostDTO) {
    const baseSlug = dto.slug ?? slugify(dto.title.en)
    let slug = baseSlug
    let attempt = 0
    while (await BlogPostModel.exists({ slug })) {
      attempt++
      slug = `${baseSlug}-${attempt}`
    }
    const post = await BlogPostModel.create({ ...dto, slug })
    return post.toObject()
  },

  async update(id: string, dto: UpdateBlogPostDTO) {
    if (dto.slug) {
      if (await BlogPostModel.exists({ slug: dto.slug, _id: { $ne: id } })) {
        throw new ConflictError('Slug already exists')
      }
    }
    const post = await BlogPostModel.findByIdAndUpdate(
      id,
      { $set: dto },
      { new: true, runValidators: true }
    ).lean()
    if (!post) throw new NotFoundError('Blog post')
    return post
  },

  async setStatus(id: string, status: 'published' | 'draft') {
    const update: Record<string, unknown> = { status }
    if (status === 'published') update['publishedAt'] = new Date()
    const post = await BlogPostModel.findByIdAndUpdate(id, { $set: update }, { new: true }).lean()
    if (!post) throw new NotFoundError('Blog post')
    return post
  },

  async delete(id: string) {
    const post = await BlogPostModel.findByIdAndUpdate(
      id,
      { $set: { deletedAt: new Date() } },
      { new: true }
    )
    if (!post) throw new NotFoundError('Blog post')
  },

  async getAllPublishedSlugs(): Promise<string[]> {
    const posts = await BlogPostModel.find({ status: 'published', deletedAt: null }).select('slug').lean()
    return posts.map((p) => p.slug)
  },
}
