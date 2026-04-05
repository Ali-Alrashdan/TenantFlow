'use client'

import Link from 'next/link'
import { useProjects } from '@/hooks'
import { LoadingSpinner, ErrorBanner } from '@/components/ui'

export default function TasksPage() {
  const { projects, isLoading, error, refresh } = useProjects()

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
      <div>
        <h2 className="text-3xl font-extrabold font-headline tracking-tight text-on-surface">
          Tasks
        </h2>
        <p className="text-on-surface-variant mt-1">
          View and manage tasks across all projects
        </p>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-16">
          <span className="material-symbols-outlined text-6xl text-on-surface-variant/50 mb-4">
            task_alt
          </span>
          <h3 className="text-xl font-semibold text-on-surface mb-2">No projects yet</h3>
          <p className="text-on-surface-variant mb-6">
            Create a project first to start adding tasks
          </p>
          <Link
            href="/projects"
            className="px-6 py-3 bg-primary text-on-primary rounded-lg font-label font-bold text-sm uppercase tracking-wider"
          >
            Go to Projects
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-on-surface-variant">
            Select a project to view its tasks:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}/board`}
                className="bg-surface-container-lowest p-4 rounded-xl hover:bg-surface-bright transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-primary/10 text-primary">
                    <span className="material-symbols-outlined">{project.icon || 'folder'}</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-on-surface">{project.name}</h4>
                    <p className="text-sm text-on-surface-variant">
                      {project.taskCounts?.total || 0} tasks
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
