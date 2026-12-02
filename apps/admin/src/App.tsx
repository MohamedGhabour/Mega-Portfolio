import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ProtectedLayout from './components/ui/ProtectedLayout'
import LoginPage from './pages/auth/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ProjectsPage from './pages/projects/ProjectsPage'
import ProjectFormPage from './pages/projects/ProjectFormPage'
import BlogPage from './pages/blog/BlogPage'
import BlogFormPage from './pages/blog/BlogFormPage'
import SkillsPage from './pages/skills/SkillsPage'
import SkillFormPage from './pages/skills/SkillFormPage'
import ExperiencePage from './pages/experience/ExperiencePage'
import ExperienceFormPage from './pages/experience/ExperienceFormPage'
import ServicesPage from './pages/services/ServicesPage'
import ServiceFormPage from './pages/services/ServiceFormPage'
import BookingsPage from './pages/bookings/BookingsPage'
import ContactsPage from './pages/contacts/ContactsPage'
import MediaPage from './pages/media/MediaPage'
import SettingsPage from './pages/settings/SettingsPage'
import AuditPage from './pages/audit/AuditPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/new" element={<ProjectFormPage />} />
            <Route path="/projects/:id/edit" element={<ProjectFormPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/new" element={<BlogFormPage />} />
            <Route path="/blog/:id/edit" element={<BlogFormPage />} />
            <Route path="/skills" element={<SkillsPage />} />
            <Route path="/skills/new" element={<SkillFormPage />} />
            <Route path="/skills/:id/edit" element={<SkillFormPage />} />
            <Route path="/experience" element={<ExperiencePage />} />
            <Route path="/experience/new" element={<ExperienceFormPage />} />
            <Route path="/experience/:id/edit" element={<ExperienceFormPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/new" element={<ServiceFormPage />} />
            <Route path="/services/:id/edit" element={<ServiceFormPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="/media" element={<MediaPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/audit" element={<AuditPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
