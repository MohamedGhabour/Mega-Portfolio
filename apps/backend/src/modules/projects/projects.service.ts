import { ProjectModel } from './projects.model'
import { slugify } from '../../shared/utils/slugify'
import { NotFoundError, ConflictError } from '../../shared/errors/app-error'
import { buildPaginatedResponse, skipFromPagination } from '../../shared/utils/pagination'
import type { CreateProjectDTO, UpdateProjectDTO, ProjectQuery } from './projects.dto'

export const projectsService = {
  async list(query: ProjectQuery) {
    const filter: Record<string, unknown> = {}
    if (query.status) filter['status'] = query.status
    if (query.category) filter['category'] = query.category
    if (query.featured !== undefined) filter['featured'] = query.featured

    const [items, total] = await Promise.all([
      ProjectModel.find(filter)
        .sort({ featured: -1, order: 1, createdAt: -1 })
        .skip(skipFromPagination(query))
        .limit(query.limit)
        .lean(),
      ProjectModel.countDocuments(filter),
    ])

    return buildPaginatedResponse(items, total, query)
  },

  async getPublished(query: ProjectQuery) {
    return projectsService.list({ ...query, status: 'published' })
  },

  async getBySlug(slug: string) {
    const project = await ProjectModel.findOne({ slug }).lean()
    if (!project) throw new NotFoundError('Project')
    return project
  },

  async create(dto: CreateProjectDTO) {
    const baseSlug = dto.slug ?? slugify(dto.title.en)
    let slug = baseSlug
    let attempt = 0

    while (await ProjectModel.exists({ slug })) {
      attempt++
      slug = `${baseSlug}-${attempt}`
    }

    const project = await ProjectModel.create({ ...dto, slug })
    return project.toObject()
  },

  async update(slug: string, dto: UpdateProjectDTO) {
    if (dto.slug && dto.slug !== slug) {
      const conflict = await ProjectModel.exists({ slug: dto.slug })
      if (conflict) throw new ConflictError('Slug already exists')
    }

    const project = await ProjectModel.findOneAndUpdate(
      { slug },
      { $set: dto },
      { new: true, runValidators: true }
    ).lean()

    if (!project) throw new NotFoundError('Project')
    return project
  },

  async setStatus(slug: string, status: 'published' | 'draft' | 'archived') {
    const project = await ProjectModel.findOneAndUpdate(
      { slug },
      { $set: { status } },
      { new: true }
    ).lean()
    if (!project) throw new NotFoundError('Project')
    return project
  },

  async delete(slug: string) {
    const result = await ProjectModel.deleteOne({ slug })
    if (result.deletedCount === 0) throw new NotFoundError('Project')
  },
}
