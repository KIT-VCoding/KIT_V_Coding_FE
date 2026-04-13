import { Link, Outlet, useLocation } from 'react-router-dom'
import HeaderProfileMenu from './HeaderProfileMenu'

export default function Layout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const isUpdates = pathname === '/updates'
  const isSessionWorkspace = /^\/sessions\/[^/]+$/.test(pathname)
  const isFullViewportBody = isSessionWorkspace || isHome || isUpdates

  return (
    <div
      className={
        isFullViewportBody
          ? 'flex h-dvh max-h-dvh min-h-0 flex-col overflow-hidden text-slate-900 dark:text-slate-100'
          : 'flex min-h-screen flex-col text-slate-900 dark:text-slate-100'
      }
    >
      <header className="shrink-0 border-b border-slate-200/90 bg-white shadow-sm dark:border-neutral-800 dark:bg-[#141414]">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-4 sm:gap-4">
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-slate-900 transition hover:text-purple-700 dark:text-white dark:hover:text-purple-300"
          >
            사고과정 시각화 학습 AI
          </Link>
          <HeaderProfileMenu />
        </div>
      </header>
      <main
        className={
          isHome || isUpdates
            ? 'flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white p-0 dark:bg-[#141414]'
            : isSessionWorkspace
              ? 'flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white dark:bg-[#141414]'
              : 'flex min-h-0 w-full flex-1 flex-col bg-white px-4 py-8 dark:bg-[#141414]'
        }
      >
        <div
          className={
            isSessionWorkspace || isHome || isUpdates
              ? 'flex min-h-0 h-full min-w-0 w-full flex-1 flex-col overflow-hidden'
              : 'flex min-h-0 w-full flex-1 flex-col'
          }
        >
          <Outlet />
        </div>
      </main>
    </div>
  )
}
