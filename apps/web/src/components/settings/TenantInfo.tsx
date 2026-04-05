'use client'

import { useCurrentTenant, useMemberships } from '@/stores'

export default function TenantInfo() {
  const currentTenant = useCurrentTenant()
  const memberships = useMemberships()

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'OWNER':
        return 'bg-purple-100 text-purple-700 border-purple-200'
      case 'ADMIN':
        return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'MEMBER':
        return 'bg-green-100 text-green-700 border-green-200'
      case 'VIEWER':
        return 'bg-slate-100 text-slate-700 border-slate-200'
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200'
    }
  }

  return (
    <div className="bg-surface-container-lowest rounded-xl p-6">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
          <span className="material-symbols-outlined text-secondary">business</span>
        </div>
        <div>
          <h3 className="text-lg font-bold font-headline text-on-surface">
            Current Workspace
          </h3>
          <p className="text-sm text-on-surface-variant">
            Your active workspace details
          </p>
        </div>
      </div>

      {currentTenant ? (
        <div className="space-y-4">
          <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/20">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-primary-container flex items-center justify-center">
                {currentTenant.tenant.logo ? (
                  <img
                    src={currentTenant.tenant.logo}
                    alt={currentTenant.tenant.name}
                    className="w-full h-full rounded-xl object-cover"
                  />
                ) : (
                  <span className="text-2xl font-bold text-on-primary-container">
                    {currentTenant.tenant.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="flex-1">
                <h4 className="text-lg font-bold text-on-surface">
                  {currentTenant.tenant.name}
                </h4>
                <p className="text-sm text-on-surface-variant">
                  tenantflow.app/{currentTenant.tenant.slug}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getRoleBadgeColor(currentTenant.role)}`}>
                {currentTenant.role}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-surface-container-low rounded-lg">
              <p className="text-xs text-on-surface-variant uppercase tracking-wider font-medium mb-1">
                Plan
              </p>
              <p className="text-sm font-bold text-on-surface capitalize">
                {currentTenant.tenant.plan}
              </p>
            </div>
            <div className="p-4 bg-surface-container-low rounded-lg">
              <p className="text-xs text-on-surface-variant uppercase tracking-wider font-medium mb-1">
                Your Role
              </p>
              <p className="text-sm font-bold text-on-surface">
                {currentTenant.role}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-surface-container-low">
            <p className="text-xs text-on-surface-variant mb-3">
              You have access to {memberships.length} workspace{memberships.length !== 1 ? 's' : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              {memberships.slice(0, 5).map((membership) => (
                <div
                  key={membership.id}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 ${
                    membership.tenantId === currentTenant.tenantId
                      ? 'bg-primary/10 text-primary border border-primary/30'
                      : 'bg-surface-container-low text-on-surface-variant'
                  }`}
                >
                  <span className="w-5 h-5 rounded bg-surface-container-high flex items-center justify-center text-[10px] font-bold">
                    {membership.tenant.name.charAt(0).toUpperCase()}
                  </span>
                  {membership.tenant.name}
                  {membership.tenantId === currentTenant.tenantId && (
                    <span className="material-symbols-outlined text-xs">check_circle</span>
                  )}
                </div>
              ))}
              {memberships.length > 5 && (
                <div className="px-3 py-1.5 rounded-lg text-xs font-medium bg-surface-container-low text-on-surface-variant">
                  +{memberships.length - 5} more
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">
            domain_disabled
          </span>
          <p className="text-sm text-on-surface-variant">
            No workspace selected
          </p>
        </div>
      )}
    </div>
  )
}
