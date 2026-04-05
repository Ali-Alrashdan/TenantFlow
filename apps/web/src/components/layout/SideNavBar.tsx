'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCurrentTenant, useCanCreate } from '@/stores'
import { CreateProjectModal } from '@/components/projects'

interface SideNavBarProps {
  open: boolean
}

const navItems = [
  { icon: 'dashboard', label: 'Dashboard', href: '/' },
  { icon: 'view_kanban', label: 'Projects', href: '/projects' },
  { icon: 'assignment', label: 'Tasks', href: '/tasks' },
  { icon: 'group', label: 'Members', href: '/members' },
  { icon: 'settings', label: 'Settings', href: '/settings' },
]

export default function SideNavBar({ open }: SideNavBarProps) {
  const pathname = usePathname()
  const currentTenant = useCurrentTenant()
  const canCreate = useCanCreate()
  const [showCreateModal, setShowCreateModal] = useState(false)

  return (
    <aside className={`${open ? 'flex' : 'hidden'} md:flex flex-col h-full py-6 bg-slate-50 dark:bg-slate-900 h-screen w-64 border-r-0 font-manrope tracking-tight font-medium`}>
      <div className="px-6 mb-8 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center">
          <span className="material-symbols-outlined text-white text-lg">architecture</span>
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white truncate max-w-[160px]">
            {currentTenant?.tenant.name || 'Atelier Workspace'}
          </h1>
          <p className="text-xs text-slate-500 font-normal">
            {currentTenant?.tenant.plan || 'Pro Plan'}
          </p>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors scale-95 active:scale-90 duration-200 ${
                isActive
                  ? 'text-blue-600 dark:text-blue-400 font-bold border-r-2 border-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="px-4 mt-auto pt-6 space-y-1">
        {canCreate && (
          <div className="p-4 rounded-xl bg-primary/5 mb-4">
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full py-2 bg-gradient-to-br from-primary to-primary-container text-white rounded-lg font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity"
            >
              New Project
            </button>
          </div>
        )}
        <a
          href="#"
          className="flex items-center gap-3 px-3 py-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors rounded-lg"
        >
          <span className="material-symbols-outlined">help</span>
          <span>Support</span>
        </a>
        <a
          href="#"
          className="flex items-center gap-3 px-3 py-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors rounded-lg"
        >
          <span className="material-symbols-outlined">notifications</span>
          <span>Notifications</span>
        </a>
      </div>

      <CreateProjectModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={async () => {
          setShowCreateModal(false)
          window.location.href = '/projects'
        }}
      />
    </aside>
  )
}
