import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NotFoundError, ConflictError } from '../../shared/errors/app-error'

vi.mock('./projects.model', () => ({
  ProjectModel: {
    find: vi.fn(),
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    countDocuments: vi.fn(),
    create: vi.fn(),
    deleteOne: vi.fn(),
    exists: vi.fn(),
  },
}))

import { ProjectModel } from './projects.model'
import { projectsService } from './projects.service'

describe('projectsService', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getBySlug throws NotFoundError when no project', async () => {
    vi.mocked(ProjectModel.findOne).mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    } as unknown as ReturnType<typeof ProjectModel.findOne>)
    await expect(projectsService.getBySlug('nope')).rejects.toThrow(NotFoundError)
  })

  it('create generates unique slug when conflict exists', async () => {
    vi.mocked(ProjectModel.exists)
      .mockResolvedValueOnce({ _id: 'x' } as unknown as never)
      .mockResolvedValueOnce(null)

    vi.mocked(ProjectModel.create).mockResolvedValue({
      toObject: () => ({ slug: 'my-project-1' }),
    } as unknown as never)

    const result = await projectsService.create({
      title: { en: 'My Project', ar: 'مشروع' },
      summary: { en: 'Sum', ar: 'ملخص' },
      description: { en: 'Desc', ar: 'وصف' },
      year: 2026,
      tags: [],
      images: [],
      category: 'web',
      featured: false,
      order: 0,
    })

    expect(result.slug).toBe('my-project-1')
  })

  it('delete throws NotFoundError when no document deleted', async () => {
    vi.mocked(ProjectModel.deleteOne).mockResolvedValue({ deletedCount: 0 } as unknown as never)
    await expect(projectsService.delete('missing')).rejects.toThrow(NotFoundError)
  })
})
