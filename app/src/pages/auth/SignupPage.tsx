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
    <div className="mx-auto flex w-full max-w-lg flex-col justify-center px-4 py-12 sm:px-6 lg:max-w-xl">
      <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-8 shadow-lg sm:p-10">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">회원가입</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">이메일로 계정을 만듭니다.</p>

        {error ? (
          <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-base leading-relaxed text-rose-900">
            {error}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">이름</span>
            <input
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </label>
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
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">비밀번호 확인</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-indigo-600 py-3.5 text-base font-semibold text-white shadow-md transition hover:bg-indigo-700 disabled:pointer-events-none disabled:opacity-60"
          >
            {pending ? '처리 중…' : '가입하기'}
          </button>
        </form>

        <p className="mt-8 text-center text-base leading-relaxed text-slate-600">
          이미 계정이 있으신가요?{' '}
          <Link to="/login" className="font-semibold text-indigo-700 hover:text-indigo-900 hover:underline">
            로그인
          </Link>
        </p>
      </div>
    </div>
  )
}
