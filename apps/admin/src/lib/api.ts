import axios from 'axios'
import { tokenStore } from '../store/auth'
import type {
  IProject, CreateProjectDTO, UpdateProjectDTO,
  IBlogPost, CreateBlogPostDTO, UpdateBlogPostDTO,
  ISkill, CreateSkillDTO, UpdateSkillDTO,
  IExperience, CreateExperienceDTO, UpdateExperienceDTO,
  IService, CreateServiceDTO, UpdateServiceDTO,
  PaginatedResponse,
} from '@mega/types'

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
})

api.interceptors.request.use((config) => {
  const token = tokenStore.getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshing: Promise<string> | null = null

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        if (!refreshing) {
          refreshing = axios
            .post<{ data: { accessToken: string; user: { id: string; email: string; name: string; role: 'super_admin' | 'editor' | 'visitor' } } }>(
              '/api/v1/auth/admin/refresh',
              {},
              { withCredentials: true }
            )
            .then((res) => {
              const { accessToken, user } = res.data.data
              tokenStore.setAuth(accessToken, user)
              return accessToken
            })
            .finally(() => { refreshing = null })
        }
        const newToken = await refreshing
        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      } catch {
        tokenStore.clearAuth()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// ─── Domain API modules ───────────────────────────────────────────────────────

export const projectsApi = {
  list: (page = 1, limit = 20) =>
    api.get<PaginatedResponse<IProject>>(`/projects?page=${page}&limit=${limit}&adminView=true`).then((r) => r.data),
  get: (id: string) => api.get<{ data: IProject }>(`/projects/admin/${id}`).then((r) => r.data.data),
  create: (dto: CreateProjectDTO) => api.post<{ data: IProject }>('/projects', dto).then((r) => r.data.data),
  update: (id: string, dto: UpdateProjectDTO) => api.patch<{ data: IProject }>(`/projects/${id}`, dto).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/projects/${id}`),
  publish: (id: string) => api.post(`/projects/${id}/publish`),
  unpublish: (id: string) => api.post(`/projects/${id}/unpublish`),
}

export const blogApi = {
  list: (page = 1, limit = 20) =>
    api.get<PaginatedResponse<IBlogPost>>(`/blog?page=${page}&limit=${limit}&adminView=true`).then((r) => r.data),
  get: (id: string) => api.get<{ data: IBlogPost }>(`/blog/admin/${id}`).then((r) => r.data.data),
  create: (dto: CreateBlogPostDTO) => api.post<{ data: IBlogPost }>('/blog', dto).then((r) => r.data.data),
  update: (id: string, dto: UpdateBlogPostDTO) => api.patch<{ data: IBlogPost }>(`/blog/${id}`, dto).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/blog/${id}`),
  publish: (id: string) => api.post(`/blog/${id}/publish`),
  unpublish: (id: string) => api.post(`/blog/${id}/unpublish`),
}

export const skillsApi = {
  list: (page = 1, limit = 100) =>
    api.get<PaginatedResponse<ISkill>>(`/skills?page=${page}&limit=${limit}`).then((r) => r.data),
  get: (id: string) => api.get<{ data: ISkill }>(`/skills/${id}`).then((r) => r.data.data),
  create: (dto: CreateSkillDTO) => api.post<{ data: ISkill }>('/skills', dto).then((r) => r.data.data),
  update: (id: string, dto: UpdateSkillDTO) => api.patch<{ data: ISkill }>(`/skills/${id}`, dto).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/skills/${id}`),
}

export const experienceApi = {
  list: (page = 1, limit = 50) =>
    api.get<PaginatedResponse<IExperience>>(`/experience?page=${page}&limit=${limit}`).then((r) => r.data),
  get: (id: string) => api.get<{ data: IExperience }>(`/experience/${id}`).then((r) => r.data.data),
  create: (dto: CreateExperienceDTO) => api.post<{ data: IExperience }>('/experience', dto).then((r) => r.data.data),
  update: (id: string, dto: UpdateExperienceDTO) => api.patch<{ data: IExperience }>(`/experience/${id}`, dto).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/experience/${id}`),
}

export const servicesApi = {
  list: (page = 1, limit = 50) =>
    api.get<PaginatedResponse<IService>>(`/services?page=${page}&limit=${limit}`).then((r) => r.data),
  get: (id: string) => api.get<{ data: IService }>(`/services/${id}`).then((r) => r.data.data),
  create: (dto: CreateServiceDTO) => api.post<{ data: IService }>('/services', dto).then((r) => r.data.data),
  update: (id: string, dto: UpdateServiceDTO) => api.patch<{ data: IService }>(`/services/${id}`, dto).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/services/${id}`),
}
