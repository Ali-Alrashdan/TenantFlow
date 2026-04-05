'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import { useAuthStore, useTenantStore, useUser, useCurrentTenant, useMemberships } from '@/stores'
import { TenantSwitcher } from '@/components/settings'

interface TopNavBarProps {
  onMenuClick: () => void
}

export default function TopNavBar({ onMenuClick }: TopNavBarProps) {
  const router = useRouter()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showTenantSwitcher, setShowTenantSwitcher] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const { logout } = useAuthStore()
  const { clearTenant } = useTenantStore()
  const user = useUser()
  const currentTenant = useCurrentTenant()
  const memberships = useMemberships()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    setShowUserMenu(false)
    await logout()
    clearTenant()
    router.push('/auth/login')
  }

  const handleOpenSettings = () => {
    setShowUserMenu(false)
    router.push('/settings')
  }

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'OWNER':
        return 'bg-purple-100 text-purple-700'
      case 'ADMIN':
        return 'bg-blue-100 text-blue-700'
      default:
        return 'bg-slate-100 text-slate-600'
    }
  }

  return (
    <>
      <header className="flex justify-between items-center w-full px-8 h-16 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl sticky top-0 z-40 border-b border-slate-100 dark:border-slate-800/50 shadow-sm dark:shadow-none font-inter text-sm">
        <div className="flex items-center gap-8">
          <button
            onClick={onMenuClick}
            className="md:hidden p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            <span className="material-symbols-outlined">menu</span>
          </button>
          
          <button
            onClick={() => setShowTenantSwitcher(true)}
            className="flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 rounded-lg transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-primary-container flex items-center justify-center">
              <span className="text-xs font-bold text-on-primary-container">
                {currentTenant?.tenant.name.charAt(0).toUpperCase() || 'W'}
              </span>
            </div>
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white hidden sm:block">
              {currentTenant?.tenant.name || 'Select Workspace'}
            </span>
            <span className="material-symbols-outlined text-slate-400 text-lg">unfold_more</span>
          </button>

          <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-green-100/50 border border-green-200/50">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-[10px] font-bold text-green-700 tracking-wider">LIVE</span>
          </div>

          <div className="relative max-w-md hidden lg:block">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
            <input
              className="w-64 pl-10 pr-4 py-2 rounded-full border-none bg-surface-container-low text-xs focus:ring-2 focus:ring-primary/20 transition-all outline-none"
              placeholder="Search workspace..."
              type="text"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <button className="p-2 text-slate-500 hover:text-blue-500 transition-all">
              <span className="material-symbols-outlined">wifi_tethering</span>
            </button>
            <button className="p-2 text-slate-500 hover:text-blue-500 transition-all relative">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full"></span>
            </button>
          </div>

          <button className="ml-4 px-4 py-2 bg-surface-container-lowest border border-slate-100 rounded-lg text-slate-600 font-medium hover:bg-slate-50 transition-colors shadow-sm hidden sm:block">
            Invite Team
          </button>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 pl-4 cursor-pointer hover:opacity-80 transition-opacity"
            >
              <img
                className="w-8 h-8 rounded-full border border-slate-200 object-cover"
                alt="User profile"
                src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email || 'user'}`}
              />
              <span className="material-symbols-outlined text-slate-400 text-lg">expand_more</span>
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 z-50 overflow-hidden">
                {user && (
                  <div className="px-4 py-4 bg-gradient-to-br from-primary/5 to-transparent">
                    <div className="flex items-center gap-3">
                      <img
                        className="w-12 h-12 rounded-full border-2 border-white shadow-sm object-cover"
                        alt="User profile"
                        src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                      </div>
                    </div>
                  </div>
                )}

                {currentTenant && (
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium mb-2">
                      Current Workspace
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-primary-container flex items-center justify-center">
                          <span className="text-[10px] font-bold text-on-primary-container">
                            {currentTenant.tenant.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          {currentTenant.tenant.name}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRoleBadgeColor(currentTenant.role)}`}>
                        {currentTenant.role}
                      </span>
                    </div>
                    {memberships.length > 1 && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false)
                          setShowTenantSwitcher(true)
                        }}
                        className="mt-2 text-xs text-primary hover:underline"
                      >
                        Switch workspace ({memberships.length} available)
                      </button>
                    )}
                  </div>
                )}

                <div className="py-1">
                  <button
                    onClick={handleOpenSettings}
                    className="w-full text-left px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3"
                  >
                    <span className="material-symbols-outlined text-lg text-slate-400">settings</span>
                    Settings
                  </button>
                  <button
                    onClick={() => {
                      setShowUserMenu(false)
                      setShowTenantSwitcher(true)
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3"
                  >
                    <span className="material-symbols-outlined text-lg text-slate-400">swap_horiz</span>
                    Switch Workspace
                  </button>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-700 py-1">
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2.5 text-sm text-error hover:bg-error/5 flex items-center gap-3"
                  >
                    <span className="material-symbols-outlined text-lg">logout</span>
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <TenantSwitcher
        isOpen={showTenantSwitcher}
        onClose={() => setShowTenantSwitcher(false)}
      />
    </>
  )
}
