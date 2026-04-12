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
    <div className="mx-auto flex w-full max-w-lg flex-col justify-center px-4 py-12 sm:px-6 lg:max-w-xl">
      <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-8 shadow-lg sm:p-10">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">로그인</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          이메일과 비밀번호로 로그인하세요.
        </p>

        {justRegistered ? (
          <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-base leading-relaxed text-emerald-950">
            회원가입이 완료되었습니다. 이메일과 비밀번호로 로그인해 주세요.
          </p>
        ) : null}

        {error ? (
          <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-base leading-relaxed text-rose-900">
            {error}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">이메일</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">비밀번호</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-indigo-600 py-3.5 text-base font-semibold text-white shadow-md transition hover:bg-indigo-700 disabled:pointer-events-none disabled:opacity-60"
          >
            {pending ? '로그인 중…' : '로그인'}
          </button>
        </form>

        <p className="mt-8 text-center text-base leading-relaxed text-slate-600">
          계정이 없으신가요?{' '}
          <Link to="/signup" className="font-semibold text-indigo-700 hover:text-indigo-900 hover:underline">
            회원가입
          </Link>
        </p>
      </div>
    </div>
  )
}
