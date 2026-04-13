import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/model/useAuth'
import { isApiError, readApiMessage } from '../../shared/api/client'

export default function LoginPage() {
  const { login, user, loading: authLoading, signInWithAccessToken } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const justRegistered = Boolean((location.state as { registered?: boolean } | null)?.registered)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!authLoading && user) navigate(from, { replace: true })
  }, [authLoading, user, navigate, from])

  /** BE가 `/login?token=` 등으로 JWT를 넘기는 경우 */
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const token = params.get('token') ?? params.get('accessToken') ?? params.get('access_token')
    if (!token || authLoading) return
    setError('')
    void signInWithAccessToken(token).then((ok) => {
      if (ok) {
        navigate(from, { replace: true })
        return
      }
      setError('토큰으로 로그인할 수 없습니다. 이메일과 비밀번호로 다시 시도해 주세요.')
      navigate({ pathname: '/login', search: '' }, { replace: true })
    })
  }, [location.search, authLoading, signInWithAccessToken, navigate, from])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setPending(true)
    try {
      await login(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(readApiMessage(err) ?? (isApiError(err) ? `로그인 실패 (${err.status})` : '로그인에 실패했습니다.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="w-full max-w-sm sm:max-w-md">
      <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-lg dark:border-neutral-800 dark:bg-[#1c1c1c] sm:p-7">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">로그인</h1>

        {justRegistered ? (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-2.5 text-sm leading-relaxed text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-100">
            회원가입이 완료되었습니다. 이메일과 비밀번호로 로그인해 주세요.
          </p>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2.5 text-sm leading-relaxed text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-100">
            {error}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">이메일</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-slate-100 dark:focus:border-purple-500 dark:focus:bg-[#141414] dark:focus:ring-purple-950/60"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">비밀번호</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-slate-100 dark:focus:border-purple-500 dark:focus:bg-[#141414] dark:focus:ring-purple-950/60"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-purple-600 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-purple-700 disabled:pointer-events-none disabled:opacity-60"
          >
            {pending ? '로그인 중…' : '로그인'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          계정이 없으신가요?{' '}
          <Link
            to="/signup"
            className="font-semibold text-purple-700 hover:text-purple-900 hover:underline dark:text-purple-400 dark:hover:text-purple-300"
          >
            회원가입
          </Link>
        </p>
      </div>
    </div>
  )
}
