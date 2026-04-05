'use client'

interface EmptyStateProps {
  icon?: string
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
}

export function EmptyState({
  icon = 'inbox',
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-8 ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-surface-dim flex items-center justify-center mb-6">
        <span className="material-symbols-outlined text-3xl text-on-surface-variant">
          {icon}
        </span>
      </div>
      <h3 className="text-lg font-bold font-headline text-on-surface mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-on-surface-variant text-center max-w-sm mb-6">
          {description}
        </p>
      )}
      {action && (
        <button
          onClick={action.onClick}
          className="px-6 py-3 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-lg font-label font-bold text-sm uppercase tracking-wider shadow-lg shadow-primary/20 hover:opacity-90 transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-lg">add</span>
          {action.label}
        </button>
      )}
    </div>
  )
}

interface EmptyProjectsProps {
  onCreateProject?: () => void
}

export function EmptyProjects({ onCreateProject }: EmptyProjectsProps) {
  return (
    <EmptyState
      icon="folder_open"
      title="No projects yet"
      description="Create your first project to start organizing your work and collaborating with your team."
      action={onCreateProject ? { label: 'Create Project', onClick: onCreateProject } : undefined}
    />
  )
}

interface EmptyTasksProps {
  onCreateTask?: () => void
}

export function EmptyTasks({ onCreateTask }: EmptyTasksProps) {
  return (
    <EmptyState
      icon="assignment"
      title="No tasks in this column"
      description="Add a task to get started."
      action={onCreateTask ? { label: 'Add Task', onClick: onCreateTask } : undefined}
    />
  )
}

interface EmptyMembersProps {
  onInviteMember?: () => void
}

export function EmptyMembers({ onInviteMember }: EmptyMembersProps) {
  return (
    <EmptyState
      icon="group"
      title="No team members"
      description="Invite team members to collaborate on projects and tasks."
      action={onInviteMember ? { label: 'Invite Member', onClick: onInviteMember } : undefined}
    />
  )
}
