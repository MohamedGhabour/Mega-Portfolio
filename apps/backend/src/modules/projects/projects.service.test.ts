import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NotFoundError, ConflictError } from '../../shared/errors/app-error'

vi.mock('./projects.model', () => ({
  ProjectModel: {
    find: vi.fn(),
    findOne: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    countDocuments: vi.fn(),
    create: vi.fn(),
    exists: vi.fn(),
  },
}))

import { ProjectModel } from './projects.model'
import { projectsService } from './projects.service'

describe('projectsService', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('getBySlug', () => {
    it('throws NotFoundError when no project', async () => {
      vi.mocked(ProjectModel.findOne).mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      } as unknown as ReturnType<typeof ProjectModel.findOne>)
      await expect(projectsService.getBySlug('nope')).rejects.toThrow(NotFoundError)
    })

    it('returns project when found', async () => {
      const fakeProject = { _id: 'id1', slug: 'test', title: { en: 'Test', ar: 'اختبار' } }
      vi.mocked(ProjectModel.findOne).mockReturnValue({
        lean: vi.fn().mockResolvedValue(fakeProject),
      } as unknown as ReturnType<typeof ProjectModel.findOne>)
      const result = await projectsService.getBySlug('test')
      expect(result.slug).toBe('test')
    })
  })

  describe('getById', () => {
    it('throws NotFoundError when project not found by ID', async () => {
      vi.mocked(ProjectModel.findById).mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      } as unknown as ReturnType<typeof ProjectModel.findById>)
      await expect(projectsService.getById('missing-id')).rejects.toThrow(NotFoundError)
    })

    it('returns project when found by ID', async () => {
      const fakeProject = { _id: 'id1', slug: 'test', title: { en: 'Test', ar: 'اختبار' } }
      vi.mocked(ProjectModel.findById).mockReturnValue({
        lean: vi.fn().mockResolvedValue(fakeProject),
      } as unknown as ReturnType<typeof ProjectModel.findById>)
      const result = await projectsService.getById('id1')
      expect(result._id).toBe('id1')
    })
  })

  describe('create', () => {
    it('generates unique slug when conflict exists', async () => {
      vi.mocked(ProjectModel.exists)
        .mockResolvedValueOnce({ _id: 'x' } as unknown as never)
        .mockResolvedValueOnce(null)

      vi.mocked(ProjectModel.create).mockResolvedValue({
        toObject: () => ({ slug: 'my-project-1' }),
      } as unknown as never)

      const result = await projectsService.create({
        title: { en: 'My Project', ar: 'مشروع' },
      } as Parameters<typeof projectsService.create>[0])

      expect(result.slug).toBe('my-project-1')
    })
  })

  describe('update', () => {
    it('throws ConflictError when slug is taken by another project', async () => {
      vi.mocked(ProjectModel.exists).mockResolvedValue({ _id: 'other' } as unknown as never)
      await expect(
        projectsService.update('id1', { slug: 'taken-slug' })
      ).rejects.toThrow(ConflictError)
    })

    it('throws NotFoundError when project not found', async () => {
      vi.mocked(ProjectModel.exists).mockResolvedValue(null)
      vi.mocked(ProjectModel.findByIdAndUpdate).mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      } as unknown as ReturnType<typeof ProjectModel.findByIdAndUpdate>)
      await expect(projectsService.update('missing', { slug: 'new-slug' })).rejects.toThrow(NotFoundError)
    })
  })

  describe('delete (soft-delete)', () => {
    it('soft-deletes project by setting deletedAt', async () => {
      vi.mocked(ProjectModel.findByIdAndUpdate).mockReturnValue({
        // soft-delete returns the doc
      } as unknown as ReturnType<typeof ProjectModel.findByIdAndUpdate>)
      // findByIdAndUpdate for soft delete should not throw when doc exists
      vi.mocked(ProjectModel.findByIdAndUpdate).mockResolvedValue({ _id: 'id1' } as unknown as never)
      await expect(projectsService.delete('id1')).resolves.toBeUndefined()
    })

    it('throws NotFoundError when project not found on delete', async () => {
      vi.mocked(ProjectModel.findByIdAndUpdate).mockResolvedValue(null as unknown as never)
      await expect(projectsService.delete('missing')).rejects.toThrow(NotFoundError)
    })
  })
})
