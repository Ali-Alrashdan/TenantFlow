'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { useTenantStore, useCurrentTenant, useCurrentRole } from '@/stores'
import { membersApi, invitationsApi } from '@/lib/api'
import { LoadingSpinner, ErrorBanner, EmptyMembers } from '@/components/ui'
import InviteMemberModal from '@/components/members/InviteMemberModal'
import MemberActionsMenu from '@/components/members/MemberActionsMenu'
import RoleUpdateModal from '@/components/members/RoleUpdateModal'
import RemoveMemberModal from '@/components/members/RemoveMemberModal'
import PendingInvitations from '@/components/members/PendingInvitations'

type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

interface MemberWithStats {
  id: string
  userId: string
  tenantId: string
  role: MemberRole
  joinedAt: string
  updatedAt: string
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    avatar?: string
  }
  taskCount: number
  isOnline: boolean
  lastActiveAt?: string
}

interface MemberStats {
  totalMembers: number
  activeNow: number
  totalAssignedTasks: number
  roleDistribution: {
    owners: number
    admins: number
    members: number
    viewers: number
  }
}

interface InvitationDTO {
  id: string
  tenantId: string
  email: string
  role: MemberRole
  token: string
  expiresAt: string
  acceptedAt?: string
  createdAt: string
  invitedBy: {
    id: string
    firstName: string
    lastName: string
    email: string
  }
}

const ROLE_BADGES: Record<MemberRole, string> = {
  OWNER: 'bg-primary/10 text-primary',
  ADMIN: 'bg-primary/10 text-primary',
  MEMBER: 'bg-secondary/10 text-secondary',
  VIEWER: 'bg-surface-container-high text-on-surface-variant',
}

const ROLE_LABELS: Record<MemberRole, string> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  MEMBER: 'Editor',
  VIEWER: 'Viewer',
}

interface MemberRowProps {
  member: MemberWithStats
  currentUserRole: MemberRole | null
  onEditRole: (member: MemberWithStats) => void
  onRemove: (member: MemberWithStats) => void
}

function MemberRow({ member, currentUserRole, onEditRole, onRemove }: MemberRowProps) {
  const canManage = currentUserRole === 'OWNER' || currentUserRole === 'ADMIN'
  const canEditThisMember = canManage && member.role !== 'OWNER'
  const canRemoveThisMember = canManage && member.role !== 'OWNER'

  return (
    <tr className="hover:bg-surface-bright transition-colors group">
      <td className="px-6 py-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-surface-container-high border-2 border-white ring-1 ring-outline-variant/20">
              <img
                src={member.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.user.id}`}
                alt={`${member.user.firstName} ${member.user.lastName}`}
                className="w-full h-full object-cover"
              />
            </div>
            {member.isOnline && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
            )}
          </div>
          <div>
            <p className="font-bold text-on-surface tracking-tight">
              {member.user.firstName} {member.user.lastName}
            </p>
            <p className="text-xs text-on-surface-variant">{member.user.email}</p>
          </div>
        </div>
      </td>
      <td className="px-6 py-5">
        <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${ROLE_BADGES[member.role]}`}>
          {ROLE_LABELS[member.role]}
        </span>
      </td>
      <td className="px-6 py-5">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${member.isOnline ? 'bg-green-500' : 'bg-outline-variant'}`} />
          <span className={`text-sm font-medium ${member.isOnline ? 'text-on-surface' : 'text-on-surface-variant'}`}>
            {member.isOnline ? 'Online' : 'Offline'}
          </span>
        </div>
      </td>
      <td className="px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-on-surface">{member.taskCount}</span>
          <span className="text-xs text-on-surface-variant">tasks</span>
        </div>
      </td>
      <td className="px-6 py-5">
        {canManage && (canEditThisMember || canRemoveThisMember) ? (
          <MemberActionsMenu
            member={member}
            canEdit={canEditThisMember}
            canRemove={canRemoveThisMember}
            onEditRole={() => onEditRole(member)}
            onRemove={() => onRemove(member)}
          />
        ) : (
          <span className="text-xs text-on-surface-variant">—</span>
        )}
      </td>
    </tr>
  )
}

export default function MembersPage() {
  const currentTenant = useCurrentTenant()
  const currentRole = useCurrentRole() as MemberRole | null
  
  const [members, setMembers] = useState<MemberWithStats[]>([])
  const [stats, setStats] = useState<MemberStats | null>(null)
  const [pendingInvitations, setPendingInvitations] = useState<InvitationDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [editingMember, setEditingMember] = useState<MemberWithStats | null>(null)
  const [removingMember, setRemovingMember] = useState<MemberWithStats | null>(null)

  const canManageMembers = currentRole === 'OWNER' || currentRole === 'ADMIN'

  const loadData = useCallback(async () => {
    if (!currentTenant?.tenantId) return

    setIsLoading(true)
    setError(null)

    try {
      const [membersData, statsData] = await Promise.all([
        membersApi.list(currentTenant.tenantId),
        membersApi.getStats(currentTenant.tenantId),
      ])
      setMembers(membersData)
      setStats(statsData)

      if (canManageMembers) {
        const invitationsData = await invitationsApi.list(currentTenant.tenantId)
        setPendingInvitations(invitationsData.pending)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load members')
    } finally {
      setIsLoading(false)
    }
  }, [currentTenant?.tenantId, canManageMembers])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return members
    const query = searchQuery.toLowerCase()
    return members.filter(
      (m) =>
        m.user.firstName.toLowerCase().includes(query) ||
        m.user.lastName.toLowerCase().includes(query) ||
        m.user.email.toLowerCase().includes(query)
    )
  }, [members, searchQuery])

  const handleInviteSuccess = useCallback(() => {
    setShowInviteModal(false)
    loadData()
  }, [loadData])

  const handleRoleUpdateSuccess = useCallback(() => {
    setEditingMember(null)
    loadData()
  }, [loadData])

  const handleRemoveSuccess = useCallback(() => {
    setRemovingMember(null)
    loadData()
  }, [loadData])

  const handleCancelInvitation = useCallback(async (invitationId: string) => {
    if (!currentTenant?.tenantId) return
    try {
      await invitationsApi.cancel(currentTenant.tenantId, invitationId)
      loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to cancel invitation')
    }
  }, [currentTenant?.tenantId, loadData])

  const handleResendInvitation = useCallback(async (invitationId: string) => {
    if (!currentTenant?.tenantId) return
    try {
      await invitationsApi.resend(currentTenant.tenantId, invitationId)
      loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to resend invitation')
    }
  }, [currentTenant?.tenantId, loadData])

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
        <ErrorBanner message={error} onRetry={loadData} />
      </div>
    )
  }

  return (
    <main className="flex-grow p-8 overflow-y-auto">
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-on-surface mb-2 font-headline">
              Workspace Members{currentTenant?.tenant?.name ? ` - ${currentTenant.tenant.name}` : ''}
            </h1>
            <p className="text-on-surface-variant font-body">
              Manage roles, permissions, and oversight for your team.
            </p>
          </div>
          {canManageMembers && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="bg-gradient-to-br from-primary to-primary-container text-white px-8 py-4 rounded-lg font-label text-sm uppercase tracking-wider font-semibold shadow-xl shadow-primary/20 hover:scale-[1.02] transition-all flex items-center gap-3"
            >
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                person_add
              </span>
              Invite Team Member
            </button>
          )}
        </div>

        {/* Bento Grid Layout for Stats & Members */}
        <div className="grid grid-cols-12 gap-6">
          {/* Stat Card 1 - Total Members */}
          <div className="col-span-12 md:col-span-4 bg-surface-container-lowest rounded-xl p-6 relative overflow-hidden group">
            <div className="absolute left-0 top-6 bottom-6 w-1 bg-primary rounded-r-full" />
            <p className="text-sm font-medium text-on-surface-variant mb-1">Total Members</p>
            <h3 className="text-4xl font-extrabold text-on-surface tracking-tighter">
              {stats?.totalMembers || members.length}
            </h3>
            <div className="mt-4 flex items-center text-xs font-semibold text-primary">
              <span className="material-symbols-outlined text-sm mr-1">group</span>
              <span>Active workspace</span>
            </div>
          </div>

          {/* Stat Card 2 - Active Now */}
          <div className="col-span-12 md:col-span-4 bg-surface-container-lowest rounded-xl p-6 relative overflow-hidden group">
            <div className="absolute left-0 top-6 bottom-6 w-1 bg-tertiary rounded-r-full" />
            <p className="text-sm font-medium text-on-surface-variant mb-1">Active Now</p>
            <h3 className="text-4xl font-extrabold text-on-surface tracking-tighter">
              {stats?.activeNow || members.filter((m) => m.isOnline).length}
            </h3>
            <div className="mt-4 flex items-center text-xs font-semibold text-tertiary">
              <span className="material-symbols-outlined text-sm mr-1">circle</span>
              <span>High participation</span>
            </div>
          </div>

          {/* Stat Card 3 - Assigned Tasks */}
          <div className="col-span-12 md:col-span-4 bg-surface-container-lowest rounded-xl p-6 relative overflow-hidden group">
            <div className="absolute left-0 top-6 bottom-6 w-1 bg-secondary rounded-r-full" />
            <p className="text-sm font-medium text-on-surface-variant mb-1">Assigned Tasks</p>
            <h3 className="text-4xl font-extrabold text-on-surface tracking-tighter">
              {stats?.totalAssignedTasks || 0}
            </h3>
            <div className="mt-4 flex items-center text-xs font-semibold text-secondary">
              <span className="material-symbols-outlined text-sm mr-1">assignment_turned_in</span>
              <span>Across all projects</span>
            </div>
          </div>

          {/* Pending Invitations */}
          {canManageMembers && pendingInvitations.length > 0 && (
            <div className="col-span-12">
              <PendingInvitations
                invitations={pendingInvitations}
                onCancel={handleCancelInvitation}
                onResend={handleResendInvitation}
              />
            </div>
          )}

          {/* Member List Table Container */}
          <div className="col-span-12 bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border border-outline-variant/15">
            <div className="p-6 border-b border-surface-container">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold tracking-tight">Core Team</h3>
                <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-lg">
                  <span className="material-symbols-outlined text-on-surface-variant text-lg">search</span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search members..."
                    className="bg-transparent border-none focus:ring-0 text-sm font-body text-on-surface-variant placeholder:text-outline w-48"
                  />
                </div>
              </div>
            </div>

            {filteredMembers.length === 0 ? (
              <div className="p-12 text-center">
                {searchQuery ? (
                  <div>
                    <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">search_off</span>
                    <p className="text-on-surface-variant">No members found matching &ldquo;{searchQuery}&rdquo;</p>
                  </div>
                ) : (
                  <EmptyMembers />
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-container-low/50">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-on-surface-variant/70 font-label">
                        Name
                      </th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-on-surface-variant/70 font-label">
                        Role
                      </th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-on-surface-variant/70 font-label">
                        Status
                      </th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-on-surface-variant/70 font-label">
                        Work Count
                      </th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-on-surface-variant/70 font-label">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container">
                    {filteredMembers.map((member) => (
                      <MemberRow
                        key={member.id}
                        member={member}
                        currentUserRole={currentRole}
                        onEditRole={setEditingMember}
                        onRemove={setRemovingMember}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {filteredMembers.length > 0 && filteredMembers.length < members.length && (
              <div className="p-4 bg-surface-container-low/30 text-center border-t border-surface-container">
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-sm font-bold text-primary hover:underline transition-all"
                >
                  View all {members.length} members
                </button>
              </div>
            )}
          </div>

          {/* Role Distribution Section */}
          <div className="col-span-12 lg:col-span-8 bg-surface-container-lowest p-8 rounded-xl relative overflow-hidden">
            <div className="flex items-start justify-between mb-8">
              <div>
                <h3 className="text-2xl font-extrabold tracking-tight">Role Distribution</h3>
                <p className="text-sm text-on-surface-variant">Visualizing hierarchy and responsibility.</p>
              </div>
              <div className="flex -space-x-3 overflow-hidden">
                {members.slice(0, 3).map((member) => (
                  <img
                    key={member.id}
                    alt={`${member.user.firstName} ${member.user.lastName}`}
                    className="inline-block h-8 w-8 rounded-full ring-2 ring-white object-cover"
                    src={member.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.user.id}`}
                  />
                ))}
                {members.length > 3 && (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white ring-2 ring-white">
                    +{members.length - 3}
                  </div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-6">
              <div className="p-4 rounded-lg bg-surface-container-low border-l-4 border-primary">
                <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Owners</p>
                <p className="text-2xl font-black">{stats?.roleDistribution?.owners || 0}</p>
              </div>
              <div className="p-4 rounded-lg bg-surface-container-low border-l-4 border-primary">
                <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Admins</p>
                <p className="text-2xl font-black">{stats?.roleDistribution?.admins || 0}</p>
              </div>
              <div className="p-4 rounded-lg bg-surface-container-low border-l-4 border-secondary">
                <p className="text-xs font-bold text-secondary uppercase tracking-widest mb-1">Editors</p>
                <p className="text-2xl font-black">{stats?.roleDistribution?.members || 0}</p>
              </div>
              <div className="p-4 rounded-lg bg-surface-container-low border-l-4 border-outline">
                <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-1">Viewers</p>
                <p className="text-2xl font-black">{stats?.roleDistribution?.viewers || 0}</p>
              </div>
            </div>
          </div>

          {/* Team Insight Card */}
          <div className="col-span-12 lg:col-span-4 bg-primary text-white p-8 rounded-xl flex flex-col justify-between overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <span className="material-symbols-outlined text-9xl">auto_awesome</span>
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">Team Insight</h3>
              <p className="text-sm opacity-80 leading-relaxed font-body">
                {stats?.activeNow && stats.activeNow > 0
                  ? `${stats.activeNow} team member${stats.activeNow > 1 ? 's are' : ' is'} currently active. `
                  : 'No team members are currently active. '}
                {stats?.totalAssignedTasks && stats.totalAssignedTasks > 0
                  ? `There are ${stats.totalAssignedTasks} tasks assigned across the team.`
                  : 'Start assigning tasks to track workload.'}
              </p>
            </div>
            <div className="mt-8 text-xs text-white/60">
              Tenant-specific team boundaries are enforced.
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showInviteModal && currentTenant && (
        <InviteMemberModal
          tenantId={currentTenant.tenantId}
          currentUserRole={currentRole}
          onClose={() => setShowInviteModal(false)}
          onSuccess={handleInviteSuccess}
        />
      )}

      {editingMember && currentTenant && (
        <RoleUpdateModal
          tenantId={currentTenant.tenantId}
          member={editingMember}
          currentUserRole={currentRole}
          onClose={() => setEditingMember(null)}
          onSuccess={handleRoleUpdateSuccess}
        />
      )}

      {removingMember && currentTenant && (
        <RemoveMemberModal
          tenantId={currentTenant.tenantId}
          member={removingMember}
          onClose={() => setRemovingMember(null)}
          onSuccess={handleRemoveSuccess}
        />
      )}
    </main>
  )
}
