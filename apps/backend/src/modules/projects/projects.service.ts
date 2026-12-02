import { ProjectModel } from './projects.model'
import { slugify } from '../../shared/utils/slugify'
import { NotFoundError, ConflictError } from '../../shared/errors/app-error'
import { buildPaginatedResponse, skipFromPagination } from '../../shared/utils/pagination'
import type { CreateProjectDTO, UpdateProjectDTO, ProjectQuery } from './projects.dto'

export const projectsService = {
  async list(query: ProjectQuery) {
    const filter: Record<string, unknown> = { deletedAt: null }
    if (query.status !== undefined) filter['status'] = query.status

    const [items, total] = await Promise.all([
      ProjectModel.find(filter)
        .sort({ publishedAt: -1, createdAt: -1 })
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

  async getById(id: string) {
    const project = await ProjectModel.findById(id).lean()
    if (!project) throw new NotFoundError('Project')
    return project
  },

  async getBySlug(slug: string) {
    const project = await ProjectModel.findOne({ slug, deletedAt: null }).lean()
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

  async update(id: string, dto: UpdateProjectDTO) {
    if (dto.slug) {
      const conflict = await ProjectModel.exists({ slug: dto.slug, _id: { $ne: id } })
      if (conflict) throw new ConflictError('Slug already exists')
    }

    const project = await ProjectModel.findByIdAndUpdate(
      id,
      { $set: dto },
      { new: true, runValidators: true }
    ).lean()

    if (!project) throw new NotFoundError('Project')
    return project
  },

  async setStatus(id: string, status: 'published' | 'draft') {
    const update: Record<string, unknown> = { status }
    if (status === 'published') update['publishedAt'] = new Date()
    const project = await ProjectModel.findByIdAndUpdate(
      id,
      { $set: update },
      { new: true }
    ).lean()
    if (!project) throw new NotFoundError('Project')
    return project
  },

  async delete(id: string) {
    const project = await ProjectModel.findByIdAndUpdate(
      id,
      { $set: { deletedAt: new Date() } },
      { new: true }
    )
    if (!project) throw new NotFoundError('Project')
  },
}
