'use client'

import { useState } from 'react'
import { useCurrentTenant } from '@/stores'
import {
  ProfileSettings,
  TenantInfo,
  SessionManagement,
  SecuritySettings,
  TenantSwitcher,
} from '@/components/settings'

type SettingsTab = 'profile' | 'workspace' | 'sessions' | 'security'

export default function SettingsPage() {
  const tenant = useCurrentTenant()
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')
  const [showTenantSwitcher, setShowTenantSwitcher] = useState(false)

  const tabs: { id: SettingsTab; label: string; icon: string }[] = [
    { id: 'profile', label: 'Profile', icon: 'person' },
    { id: 'workspace', label: 'Workspace', icon: 'business' },
    { id: 'sessions', label: 'Sessions', icon: 'devices' },
    { id: 'security', label: 'Security', icon: 'shield' },
  ]

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-3xl font-extrabold font-headline tracking-tight text-on-surface">
            Settings
          </h2>
          <p className="text-on-surface-variant mt-1">
            Manage your account and workspace settings
          </p>
        </div>
        <button
          onClick={() => setShowTenantSwitcher(true)}
          className="flex items-center gap-3 px-4 py-2.5 bg-surface-container-lowest border border-outline-variant/30 rounded-xl hover:bg-surface-container-low transition-colors"
        >
          <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center">
            <span className="text-sm font-bold text-on-primary-container">
              {tenant?.tenant.name.charAt(0).toUpperCase() || 'W'}
            </span>
          </div>
          <div className="text-left">
            <p className="text-sm font-medium text-on-surface">
              {tenant?.tenant.name || 'Select Workspace'}
            </p>
            <p className="text-xs text-on-surface-variant">
              {tenant?.role || 'No workspace'}
            </p>
          </div>
          <span className="material-symbols-outlined text-on-surface-variant">
            unfold_more
          </span>
        </button>
      </div>

      <div className="flex gap-8">
        <nav className="w-56 shrink-0">
          <div className="sticky top-24 space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-primary/10 text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-xl">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="flex-1 min-w-0">
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <ProfileSettings />
              <TenantInfo />
            </div>
          )}

          {activeTab === 'workspace' && (
            <div className="space-y-6">
              <div className="bg-surface-container-lowest rounded-xl p-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-secondary">tune</span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-headline text-on-surface">
                      Workspace Settings
                    </h3>
                    <p className="text-sm text-on-surface-variant">
                      Configure your workspace preferences
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-2">
                      Workspace Name
                    </label>
                    <input
                      type="text"
                      defaultValue={tenant?.tenant.name || ''}
                      className="w-full px-4 py-2.5 rounded-lg border border-outline-variant/30 bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-2">
                      Workspace URL
                    </label>
                    <div className="flex items-center">
                      <span className="px-4 py-2.5 bg-surface-container-low rounded-l-lg border border-r-0 border-outline-variant/30 text-on-surface-variant text-sm">
                        tenantflow.app/
                      </span>
                      <input
                        type="text"
                        defaultValue={tenant?.tenant.slug || ''}
                        className="flex-1 px-4 py-2.5 rounded-r-lg border border-outline-variant/30 bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition text-on-surface"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-surface-container-low flex justify-end">
                  <button className="px-6 py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-lg font-label font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 transition-all">
                    Save Changes
                  </button>
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary">payments</span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-headline text-on-surface">
                      Billing & Plan
                    </h3>
                    <p className="text-sm text-on-surface-variant">
                      Manage your subscription
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-primary/5 rounded-xl border border-primary/20">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-lg font-bold text-primary uppercase tracking-wider">
                        {tenant?.tenant.plan || 'Free'} Plan
                      </span>
                      <p className="text-sm text-on-surface-variant mt-1">
                        Unlimited projects and team members
                      </p>
                    </div>
                    <span className="px-3 py-1 bg-primary-container text-on-primary-container text-xs font-bold rounded-full">
                      Active
                    </span>
                  </div>
                </div>

                <button className="w-full mt-4 py-2.5 border border-outline-variant/30 rounded-lg text-on-surface font-medium hover:bg-surface-container-low transition-colors">
                  Upgrade Plan
                </button>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-error/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-error">warning</span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-headline text-on-surface">
                      Danger Zone
                    </h3>
                    <p className="text-sm text-on-surface-variant">
                      Irreversible actions
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-error/5 rounded-xl border border-error/20">
                  <p className="text-sm text-on-surface mb-3">
                    Permanently delete this workspace and all of its data. This action cannot be undone.
                  </p>
                  <button className="px-4 py-2 bg-error text-on-error rounded-lg text-sm font-medium hover:bg-error/90 transition-colors">
                    Delete Workspace
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sessions' && <SessionManagement />}

          {activeTab === 'security' && <SecuritySettings />}
        </div>
      </div>

      <TenantSwitcher
        isOpen={showTenantSwitcher}
        onClose={() => setShowTenantSwitcher(false)}
      />
    </div>
  )
}
