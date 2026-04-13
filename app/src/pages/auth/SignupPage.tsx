import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/model/useAuth'
import { isApiError, readApiMessage } from '../../shared/api/client'

export default function SignupPage() {
  const { register, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!authLoading && user) navigate('/', { replace: true })
  }, [authLoading, user, navigate])

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (password !== password2) {
      setError('비밀번호가 서로 다릅니다.')
      return
    }
    setPending(true)
    try {
      const { needsLogin } = await register({
        name: name.trim(),
        email: email.trim(),
        password,
      })
      if (needsLogin) {
        navigate('/login', { replace: true, state: { registered: true } })
      } else {
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(
        readApiMessage(err) ??
          (isApiError(err) ? `가입 실패 (${err.status})` : '회원가입에 실패했습니다.'),
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="w-full max-w-sm sm:max-w-md">
      <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-lg dark:border-neutral-800 dark:bg-[#1c1c1c] sm:p-7">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">회원가입</h1>

        {error ? (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2.5 text-sm leading-relaxed text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-100">
            {error}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">이름</span>
            <input
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-slate-100 dark:focus:border-purple-500 dark:focus:bg-[#141414] dark:focus:ring-purple-950/60"
            />
          </label>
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
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-slate-100 dark:focus:border-purple-500 dark:focus:bg-[#141414] dark:focus:ring-purple-950/60"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">비밀번호 확인</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-slate-100 dark:focus:border-purple-500 dark:focus:bg-[#141414] dark:focus:ring-purple-950/60"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-purple-600 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-purple-700 disabled:pointer-events-none disabled:opacity-60"
          >
            {pending ? '처리 중…' : '가입하기'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          이미 계정이 있으신가요?{' '}
          <Link
            to="/login"
            className="font-semibold text-purple-700 hover:text-purple-900 hover:underline dark:text-purple-400 dark:hover:text-purple-300"
          >
            로그인
          </Link>
        </p>
      </div>
    </div>
  )
}
