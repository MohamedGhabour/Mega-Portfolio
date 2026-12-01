import { z } from 'zod'

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export type PaginationQuery = z.infer<typeof paginationSchema>

export interface PaginatedMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  { page, limit }: PaginationQuery
): { data: T[]; meta: PaginatedMeta } {
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export function skipFromPagination({ page, limit }: PaginationQuery): number {
  return (page - 1) * limit
}
