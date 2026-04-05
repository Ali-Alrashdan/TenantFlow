'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useProjects } from '@/hooks'
import { useCanCreate } from '@/stores'
import { LoadingSpinner, ErrorBanner, EmptyProjects } from '@/components/ui'
import { CreateProjectModal } from '@/components/projects'
import type { ProjectDTO } from '@shared/types'

interface ProjectListCardProps {
  project: ProjectDTO
}

function ProjectListCard({ project }: ProjectListCardProps) {
  return (
    <Link href={`/projects/${project.id}/board`}>
      <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm hover:bg-surface-bright transition-colors cursor-pointer">
        <div className="flex justify-between items-start mb-6">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary/10 text-primary">
            <span className="material-symbols-outlined">{project.icon || 'folder'}</span>
          </div>
          <span className="px-3 py-1 rounded-full bg-surface-container text-[10px] font-bold text-on-surface-variant uppercase">
            {project.category || 'Project'}
          </span>
        </div>
        <h4 className="text-lg font-bold text-on-surface mb-2">{project.name}</h4>
        <p className="text-sm text-on-surface-variant mb-6 line-clamp-2">
          {project.description || 'No description'}
        </p>
        <div className="space-y-4">
          <div className="flex justify-between text-xs font-semibold mb-1">
            <span className="text-on-surface-variant">Progress</span>
            <span className="text-on-surface">{project.progress}%</span>
          </div>
          <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${project.progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <div className="flex -space-x-2">
              {project.members?.slice(0, 3).map((member) => (
                <img
                  key={member.id}
                  className="w-6 h-6 rounded-full border-2 border-white"
                  alt={`${member.user.firstName} ${member.user.lastName}`}
                  src={member.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.user.id}`}
                />
              ))}
            </div>
            <span className="text-[10px] text-on-surface-variant font-medium">
              {new Date(project.updatedAt).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}

export default function ProjectsPage() {
  const { projects, isLoading, error, refresh, createProject } = useProjects()
  const canCreate = useCanCreate()
  const [showCreateModal, setShowCreateModal] = useState(false)

  const handleCreateProject = async (data: Parameters<typeof createProject>[0]) => {
    const result = await createProject(data)
    if (result) {
      setShowCreateModal(false)
    }
    return result
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8">
        <ErrorBanner message={error} onRetry={refresh} />
      </div>
    )
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-extrabold font-headline tracking-tight text-on-surface">
            Projects
          </h2>
          <p className="text-on-surface-variant mt-1">
            Manage and organize your team's projects
          </p>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-lg font-label font-bold text-sm uppercase tracking-wider shadow-lg shadow-primary/20 hover:opacity-90 transition-all flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <EmptyProjects onCreateProject={canCreate ? () => setShowCreateModal(true) : undefined} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <ProjectListCard key={project.id} project={project} />
          ))}
        </div>
      )}

      <CreateProjectModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateProject}
      />
    </div>
  )
}
