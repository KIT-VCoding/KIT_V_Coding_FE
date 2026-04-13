import { useCallback, useEffect, useMemo, useState } from 'react'

function IconGithub({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.089 2.91.833.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.418 22 12c0-5.523-4.477-10-10-10z"
      />
    </svg>
  )
}

function IconExternal({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconCommitHistory({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="12" r="2.5" />
      <path d="M6 8.5v7M8.2 6h6.3a3 3 0 013 3v0a3 3 0 003 3h2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** 사이드바 — GitHub 버튼 */
const repoGithubCompactClass =
  'inline-flex w-full min-w-0 items-center justify-between gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-semibold text-slate-800 shadow-sm transition hover:border-purple-300 hover:bg-white hover:text-purple-900 dark:border-neutral-600 dark:bg-neutral-800/80 dark:text-slate-100 dark:hover:border-purple-500 dark:hover:bg-neutral-800 sm:text-xs'

/** 사이드바 — 커밋 버튼 */
const commitInHeaderClass =
  'inline-flex w-full min-w-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-800 shadow-sm transition hover:border-purple-300 hover:bg-purple-50 hover:text-purple-900 dark:border-neutral-600 dark:bg-neutral-900/50 dark:text-slate-100 dark:hover:border-purple-500 dark:hover:bg-purple-950/40 sm:text-xs'

const REPOS = [
  {
    id: 'be',
    label: '백엔드 (Spring)',
    githubLabel: 'BE Github',
    commitLabel: 'BE Commit',
    owner: 'KIT-VCoding',
    repo: 'KIT_V_Coding_BE',
    url: 'https://github.com/KIT-VCoding/KIT_V_Coding_BE',
  },
  {
    id: 'fe',
    label: '프론트엔드 (React)',
    githubLabel: 'FE Github',
    commitLabel: 'FE Commit',
    owner: 'KIT-VCoding',
    repo: 'KIT_V_Coding_FE',
    url: 'https://github.com/KIT-VCoding/KIT_V_Coding_FE',
  },
] as const

/** 한국 날짜 기준 선택 가능한 일자 (2026년 4월 6일 ~ 13일) */
const SELECTABLE_YMD = [
  '2026-04-06',
  '2026-04-07',
  '2026-04-08',
  '2026-04-09',
  '2026-04-10',
  '2026-04-11',
  '2026-04-12',
  '2026-04-13',
] as const

type SelectableYmd = (typeof SELECTABLE_YMD)[number]

type GithubCommitItem = {
  sha: string
  html_url: string
  commit: {
    message: string
    author: { name?: string; date: string } | null
  }
}

function commitDateKstYmd(iso: string): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date(iso))
}

function isInDevRange(iso: string): boolean {
  const ymd = commitDateKstYmd(iso)
  return ymd >= SELECTABLE_YMD[0] && ymd <= SELECTABLE_YMD[SELECTABLE_YMD.length - 1]
}

function firstLineMessage(message: string): string {
  const line = message.split('\n')[0]?.trim() ?? ''
  return line || '(메시지 없음)'
}

function weekdayShortKo(ymd: SelectableYmd): string {
  const d = new Date(`${ymd}T12:00:00+09:00`)
  return new Intl.DateTimeFormat('ko-KR', { weekday: 'short', timeZone: 'Asia/Seoul' }).format(d)
}

async function fetchRepoCommits(owner: string, repo: string): Promise<GithubCommitItem[]> {
  const url = new URL(`https://api.github.com/repos/${owner}/${repo}/commits`)
  url.searchParams.set('per_page', '100')
  url.searchParams.set('since', '2026-04-05T00:00:00Z')
  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(text || `GitHub ${res.status}`)
  }
  const data = (await res.json()) as GithubCommitItem[]
  if (!Array.isArray(data)) return []
  return data.filter((c) => {
    const iso = c.commit.author?.date
    return iso && isInDevRange(iso)
  })
}

function filterByYmd(commits: GithubCommitItem[] | null, ymd: SelectableYmd): GithubCommitItem[] | null {
  if (commits === null) return null
  return commits.filter((c) => {
    const iso = c.commit.author?.date
    return iso && commitDateKstYmd(iso) === ymd
  })
}

export default function UpdatesPage() {
  const [beAll, setBeAll] = useState<GithubCommitItem[] | null>(null)
  const [feAll, setFeAll] = useState<GithubCommitItem[] | null>(null)
  const [error, setError] = useState('')
  const [apiFailed, setApiFailed] = useState(false)
  const [selectedYmd, setSelectedYmd] = useState<SelectableYmd>(SELECTABLE_YMD[0])

  const beCommits = useMemo(() => filterByYmd(beAll, selectedYmd), [beAll, selectedYmd])
  const feCommits = useMemo(() => filterByYmd(feAll, selectedYmd), [feAll, selectedYmd])

  const load = useCallback(async () => {
    setError('')
    setApiFailed(false)
    setBeAll(null)
    setFeAll(null)
    try {
      const [be, fe] = await Promise.all([
        fetchRepoCommits(REPOS[0].owner, REPOS[0].repo),
        fetchRepoCommits(REPOS[1].owner, REPOS[1].repo),
      ])
      setBeAll(be)
      setFeAll(fe)
    } catch {
      setApiFailed(true)
      setError('커밋 목록을 불러오지 못했습니다. 왼쪽 사이드바의 커밋 버튼에서 GitHub 로그를 확인해 주세요.')
      setBeAll([])
      setFeAll([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const selectedLabel = useMemo(() => {
    const d = new Date(`${selectedYmd}T12:00:00+09:00`)
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'short',
    }).format(d)
  }, [selectedYmd])

  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-white/90 shadow-sm backdrop-blur-md dark:bg-[#141414]">
      {error ? (
        <div
          role="alert"
          className="relative z-10 w-full shrink-0 border-b border-amber-200/90 bg-amber-50/95 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-100"
        >
          {error}
        </div>
      ) : null}

      <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col overflow-hidden lg:flex-row lg:items-stretch">
        <aside
          className="flex max-h-[38vh] min-h-0 w-full shrink-0 flex-col overflow-hidden border-b border-slate-200/90 bg-white/40 dark:border-neutral-800 dark:bg-neutral-900/50 lg:max-h-none lg:min-h-0 lg:w-72 lg:shrink-0 lg:self-stretch lg:border-b-0 lg:border-r xl:w-80"
          aria-label="날짜·저장소"
        >
          <div className="scrollbar-chat flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain px-3 py-3">
            <div className="space-y-2 border-b border-slate-200/80 pb-3 dark:border-neutral-700">
              <div className="flex flex-col gap-2">
                {REPOS.map((meta) => (
                  <a
                    key={`gh-${meta.id}`}
                    href={meta.url}
                    target="_blank"
                    rel="noreferrer"
                    title={meta.url}
                    aria-label={`${meta.githubLabel} 저장소 열기`}
                    className={repoGithubCompactClass}
                  >
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <IconGithub className="h-3.5 w-3.5 shrink-0 text-slate-700 dark:text-slate-200" />
                      <span className="truncate">{meta.githubLabel}</span>
                    </span>
                    <IconExternal className="h-3 w-3 shrink-0 opacity-70" />
                  </a>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                {REPOS.map((meta) => {
                  const commitsUrl = `${meta.url}/commits/main`
                  return (
                    <a
                      key={`cm-${meta.id}`}
                      href={commitsUrl}
                      target="_blank"
                      rel="noreferrer"
                      title={commitsUrl}
                      aria-label={`${meta.commitLabel} 로그 열기`}
                      className={commitInHeaderClass}
                    >
                      <IconCommitHistory className="h-3.5 w-3.5 shrink-0 text-purple-600 dark:text-purple-400" />
                      <span className="truncate">{meta.commitLabel}</span>
                    </a>
                  )
                })}
              </div>
            </div>

            <p className="mt-3 text-center text-sm font-semibold text-slate-900 dark:text-white">{selectedLabel}</p>
            <div className="mt-3 grid grid-cols-4 gap-2" role="tablist" aria-label="4월 6일부터 13일까지">
              {SELECTABLE_YMD.map((ymd) => {
                const day = Number(ymd.slice(8))
                const selected = selectedYmd === ymd
                return (
                  <button
                    key={ymd}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`4월 ${day}일 ${weekdayShortKo(ymd)}`}
                    onClick={() => setSelectedYmd(ymd)}
                    className={`flex min-h-[2.85rem] flex-col items-center justify-center rounded-lg border px-0.5 py-1.5 text-center transition ${
                      selected
                        ? 'border-purple-500 bg-purple-50 text-purple-900 shadow-sm dark:border-purple-500 dark:bg-purple-950/50 dark:text-purple-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-neutral-600 dark:bg-neutral-900/40 dark:text-slate-200 dark:hover:border-neutral-500 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="text-base font-bold tabular-nums leading-none">{day}</span>
                    <span className="mt-0.5 text-[9px] font-medium opacity-80">{weekdayShortKo(ymd)}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </aside>

        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white/30 dark:bg-[#141414]/90">
          <div className="scrollbar-chat flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain px-4 py-4 sm:px-6 sm:py-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">업데이트</h1>

            <div className="mt-6 max-w-3xl space-y-8">
              {REPOS.map((meta, i) => {
                const commits = i === 0 ? beCommits : feCommits
                return (
                  <section
                    key={meta.id}
                    className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-sm dark:border-neutral-700 dark:bg-[#1c1c1c]/95 sm:p-6"
                  >
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{meta.label}</h2>

                    {commits === null ? (
                      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">불러오는 중…</p>
                    ) : commits.length === 0 && apiFailed ? (
                      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                        커밋 목록을 표시할 수 없습니다. 왼쪽 사이드바의 커밋 버튼으로 GitHub에서 확인해 주세요.
                      </p>
                    ) : commits.length === 0 ? (
                      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                        선택한 날짜(한국 기준)에 커밋이 없습니다.
                      </p>
                    ) : (
                      <ol className="mt-4 space-y-2 text-sm">
                        {commits.map((c) => {
                          const iso = c.commit.author?.date ?? ''
                          const when = iso
                            ? new Intl.DateTimeFormat('ko-KR', {
                                timeZone: 'Asia/Seoul',
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              }).format(new Date(iso))
                            : ''
                          return (
                            <li key={c.sha}>
                              <a
                                href={c.html_url}
                                target="_blank"
                                rel="noreferrer"
                                className="block rounded-lg border border-transparent px-2 py-2 transition hover:border-slate-200 hover:bg-slate-50 dark:hover:border-neutral-600 dark:hover:bg-neutral-800/80"
                              >
                                <span className="font-medium text-slate-900 dark:text-slate-100">
                                  {firstLineMessage(c.commit.message)}
                                </span>
                                <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                                  {when} ·{' '}
                                  <code className="rounded bg-slate-100 px-1 dark:bg-neutral-900">{c.sha.slice(0, 7)}</code>
                                </span>
                              </a>
                            </li>
                          )
                        })}
                      </ol>
                    )}
                  </section>
                )
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
