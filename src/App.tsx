import { Navigate, Route, Routes } from 'react-router'
import {
  AdminProjectPreview,
  AdminProjects,
} from './features/project/project-admin'
import { AdminProjectEditor } from './features/project/project-admin-editor'
import {
  ProjectApplications,
  ProjectApply,
  ProjectSubmission,
} from './features/project/project-application'
import {
  ProjectCompletions,
  ProjectMyPage,
} from './features/project/project-my-page'
import { ProjectOperations } from './features/project/project-operations'
import { ProjectDetail, ProjectList } from './features/project/project-public'
import { ProjectSelection } from './features/project/project-selection'
import {
  AdminOnly,
  MessagePage,
  ProjectLayout,
} from './features/project/project-shared'
import './features/project/project.css'
import './features/project/project-selection.css'

export default function App() {
  return (
    <Routes>
      <Route element={<ProjectLayout />}>
        <Route index element={<Navigate to="/projects" replace />} />
        <Route path="projects" element={<ProjectList />} />
        <Route path="projects/all" element={<ProjectList archive />} />
        <Route path="projects/:projectId" element={<ProjectDetail />} />
        <Route path="projects/:projectId/apply" element={<ProjectApply />} />
        <Route path="projects/applications" element={<ProjectApplications />} />
        <Route path="mypage" element={<ProjectMyPage />} />
        <Route path="mypage/completions" element={<ProjectCompletions />} />
        <Route
          path="projects/applications/:applicationId"
          element={<ProjectSubmission />}
        />
        <Route
          path="projects/applications/:applicationId/complete"
          element={<ProjectSubmission complete />}
        />
        <Route
          path="admin/projects"
          element={
            <AdminOnly>
              <AdminProjects />
            </AdminOnly>
          }
        />
        <Route
          path="admin/projects/new"
          element={
            <AdminOnly>
              <AdminProjectEditor />
            </AdminOnly>
          }
        />
        <Route
          path="admin/projects/:projectId/edit"
          element={
            <AdminOnly>
              <AdminProjectEditor />
            </AdminOnly>
          }
        />
        <Route
          path="admin/projects/:projectId/selection"
          element={
            <AdminOnly>
              <ProjectSelection />
            </AdminOnly>
          }
        />
        <Route
          path="admin/projects/:projectId/operations"
          element={
            <AdminOnly>
              <ProjectOperations />
            </AdminOnly>
          }
        />
        <Route
          path="admin/projects/:projectId/preview"
          element={
            <AdminOnly>
              <AdminProjectPreview />
            </AdminOnly>
          }
        />
        <Route
          path="*"
          element={
            <MessagePage
              title="페이지를 찾을 수 없습니다."
              description="Project 목록에서 다시 확인해 주세요."
            />
          }
        />
      </Route>
    </Routes>
  )
}
