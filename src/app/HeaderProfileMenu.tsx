import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/model/useAuth'
import { AUTH_REQUIRED } from '../shared/constants/authFeatureFlags'
import { applyTheme, getStoredTheme, type ThemeMode } from '../shared/lib/theme'

function IconSun({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  )
}

function IconMoon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function IconSystem({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  )
}

function IconCalendar({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" strokeLinejoin="round" />
      <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
    </svg>
  )
}

function IconLogout({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function HeaderProfileMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme())
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    if (open) {
      document.addEventListener('mousedown', onDocMouseDown)
      return () => document.removeEventListener('mousedown', onDocMouseDown)
    }
  }, [open])

  useEffect(() => {
    if (open) setTheme(getStoredTheme())
  }, [open])

  const pickTheme = useCallback((mode: ThemeMode) => {
    setTheme(mode)
    applyTheme(mode)
  }, [])

  async function handleLogout() {
    setOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  const label = user?.name ?? user?.email ?? '메뉴'

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex max-w-[220px] items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-[15px] font-medium text-slate-800 transition hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="truncate" title={user?.email}>
          {AUTH_REQUIRED ? label : '설정'}
        </span>
        <svg className="h-4 w-4 shrink-0 opacity-60" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M7 10l5 5 5-5H7z" />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-100 mt-1 w-[15.5rem] rounded-xl border border-slate-200/90 bg-white py-1.5 text-sm shadow-lg dark:border-neutral-700 dark:bg-[#1c1c1c]"
        >
          {AUTH_REQUIRED && user ? (
            <div className="px-3 py-1.5">
              <p className="truncate text-xs text-slate-500 dark:text-neutral-400" title={user.email}>
                {user.name ?? user.email}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-neutral-500" title={user.email}>
                {user.email}
              </p>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 px-3 py-1.5">
            <span className="shrink-0 text-sm text-slate-700 dark:text-slate-200">테마</span>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                role="menuitem"
                aria-label="라이트 모드"
                title="라이트 모드"
                onClick={() => pickTheme('light')}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-neutral-800 ${
                  theme === 'light'
                    ? 'bg-purple-100 text-purple-900 ring-1 ring-purple-400 dark:bg-neutral-800 dark:text-amber-200 dark:ring-purple-500'
                    : ''
                }`}
              >
                <IconSun className="h-4 w-4 shrink-0 text-amber-500" />
              </button>
              <button
                type="button"
                role="menuitem"
                aria-label="다크 모드"
                title="다크 모드"
                onClick={() => pickTheme('dark')}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-neutral-800 ${
                  theme === 'dark'
                    ? 'bg-purple-100 text-purple-900 ring-1 ring-purple-400 dark:bg-neutral-800 dark:text-purple-200 dark:ring-purple-500'
                    : ''
                }`}
              >
                <IconMoon className="h-4 w-4 shrink-0 text-purple-500 dark:text-purple-300" />
              </button>
              <button
                type="button"
                role="menuitem"
                aria-label="시스템 모드"
                title="시스템 모드"
                onClick={() => pickTheme('system')}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-neutral-800 ${
                  theme === 'system'
                    ? 'bg-purple-100 text-purple-900 ring-1 ring-purple-400 dark:bg-neutral-800 dark:text-slate-100 dark:ring-purple-500'
                    : ''
                }`}
              >
                <IconSystem className="h-4 w-4 shrink-0 text-slate-500 dark:text-neutral-400" />
              </button>
            </div>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              navigate('/updates')
            }}
            className="mx-1 flex w-[calc(100%-0.5rem)] items-center gap-2 rounded-lg px-2 py-2 text-left text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-neutral-800"
          >
            <IconCalendar className="h-4 w-4 shrink-0 text-slate-500 dark:text-neutral-400" />
            업데이트
          </button>

          {AUTH_REQUIRED ? (
            <>
              <div className="my-1 border-t border-slate-200 dark:border-neutral-700" />
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleLogout()}
                className="mx-1 flex w-[calc(100%-0.5rem)] items-center gap-2 rounded-lg px-2 py-2 text-left text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-neutral-800"
              >
                <IconLogout className="h-4 w-4 shrink-0 opacity-90" />
                로그아웃
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
