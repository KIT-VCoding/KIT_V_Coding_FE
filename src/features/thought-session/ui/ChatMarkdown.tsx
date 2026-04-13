import type { Components } from 'react-markdown'
import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'

const components: Components = {
  p({ children }) {
    return <p className="mb-3 last:mb-0 leading-[1.65] text-slate-800 dark:text-slate-200">{children}</p>
  },
  strong({ children }) {
    return <strong className="font-semibold text-slate-900 dark:text-white">{children}</strong>
  },
  em({ children }) {
    return <em className="italic text-slate-800 dark:text-slate-300">{children}</em>
  },
  h1({ children }) {
    return <h1 className="mt-4 mb-2 text-xl font-bold text-slate-900 first:mt-0 dark:text-white">{children}</h1>
  },
  h2({ children }) {
    return <h2 className="mt-4 mb-2 text-lg font-bold text-slate-900 first:mt-0 dark:text-white">{children}</h2>
  },
  h3({ children }) {
    return <h3 className="mt-3 mb-1.5 text-base font-bold text-slate-900 first:mt-0 dark:text-white">{children}</h3>
  },
  ul({ children }) {
    return (
      <ul className="my-3 list-outside list-disc space-y-1 pl-6 marker:text-slate-500 dark:marker:text-slate-400">
        {children}
      </ul>
    )
  },
  ol({ children }) {
    return (
      <ol className="my-3 list-outside list-decimal space-y-1 pl-6 marker:text-slate-500 dark:marker:text-slate-400">
        {children}
      </ol>
    )
  },
  li({ children }) {
    return (
      <li className="leading-relaxed text-slate-800 dark:text-slate-200 [&>p]:mb-2 [&>p]:last:mb-0 [&>ul]:mt-2 [&>ol]:mt-2">
        {children}
      </li>
    )
  },
  blockquote({ children }) {
    return (
      <blockquote className="my-3 border-l-4 border-slate-300 pl-4 text-slate-600 dark:border-slate-600 dark:text-slate-400">
        {children}
      </blockquote>
    )
  },
  a({ children, href }) {
    return (
      <a
        href={href}
        className="font-medium text-purple-600 underline-offset-2 hover:text-purple-800 dark:text-purple-400 dark:hover:text-purple-300"
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    )
  },
  hr() {
    return <hr className="my-6 border-slate-200 dark:border-slate-700" />
  },
  del({ children }) {
    return <del className="text-slate-500 line-through dark:text-slate-500">{children}</del>
  },
  table({ children }) {
    return (
      <div className="my-3 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-600">
        <table className="min-w-full border-collapse text-sm">{children}</table>
      </div>
    )
  },
  thead({ children }) {
    return <thead className="bg-slate-50 dark:bg-slate-800/80">{children}</thead>
  },
  tbody({ children }) {
    return <tbody>{children}</tbody>
  },
  tr({ children }) {
    return <tr className="border-b border-slate-200 last:border-b-0 dark:border-slate-600">{children}</tr>
  },
  th({ children }) {
    return (
      <th className="border border-slate-200 px-3 py-2 text-left font-semibold text-slate-900 dark:border-slate-600 dark:text-white">
        {children}
      </th>
    )
  },
  td({ children }) {
    return (
      <td className="border border-slate-200 px-3 py-2 align-top text-slate-800 dark:border-slate-600 dark:text-slate-200">
        {children}
      </td>
    )
  },
  code({ className, children, ...props }) {
    const isBlock = Boolean(className?.includes('language-'))
    if (isBlock) {
      return (
        <code className={`${className ?? ''} block font-mono text-sm whitespace-pre`} {...props}>
          {children}
        </code>
      )
    }
    return (
      <code
        className="wrap-break-word rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
        {...props}
      >
        {children}
      </code>
    )
  },
  pre({ children }) {
    return (
      <pre className="my-3 max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed dark:border-slate-600 dark:bg-slate-900 [&>code]:whitespace-pre [&>code]:break-normal">
        {children}
      </pre>
    )
  },
}

type Props = {
  text: string
  className?: string
}

/** 백엔드/모델이 이스케이프·전각 기호·굵게 구분자 공백 등으로 마크다운이 깨질 때 복구합니다. */
function preprocessAiMarkdown(raw: string): string {
  let s = raw.replace(/\r\n/g, '\n')
  s = s.replace(/\uFEFF/g, '')
  s = s.replace(/[\u200B-\u200D]/g, '')
  s = s.replace(/\uFF0A/g, '*')
  s = s.replace(/\uFF3F/g, '_')

  for (let i = 0; i < 6; i++) {
    const next = s
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\([\\`*_{}[\]()#+\-.!|>~])/g, '$1')
    if (next === s) break
    s = next
  }

  s = s.replace(/\*\*\s*([^*\n]+?)\s*\*\*/g, '**$1**')
  return s
}

/** 응답 전체가 ```markdown … ``` 한 덩어리로 올 때 코드 블록 대신 마크다운으로 파싱되게 합니다. */
function unwrapOuterMarkdownFence(s: string): string {
  const t = s.trim()
  if (!t || !t.startsWith('```')) return s

  const firstNl = t.indexOf('\n')
  const lastFenceStart = t.lastIndexOf('\n```')
  if (firstNl === -1 || lastFenceStart === -1 || lastFenceStart <= firstNl) return s
  if (t.slice(lastFenceStart + 1).trim() !== '```') return s

  const lang = t.slice(3, firstNl).trim().toLowerCase()
  const inner = t.slice(firstNl + 1, lastFenceStart)
  const allowUnwrap = lang === '' || lang === 'markdown' || lang === 'md'
  const looksLikeMarkdown =
    /(^|\n)#{1,6}\s/.test(inner) ||
    /(^|\n)\s*[-*+]\s/.test(inner) ||
    /(^|\n)\s*\d+\.\s\S/.test(inner) ||
    /\*\*[\s\S]*?\*\*/.test(inner) ||
    /(^|\n)>\s/.test(inner) ||
    /[.!?…]\s*\*\*/.test(inner)

  if (allowUnwrap && looksLikeMarkdown) return inner

  return s
}

/** AI 답변 등 마크다운 문자열을 안전하게 HTML로 렌더링합니다. */
export default function ChatMarkdown({ text, className = '' }: Props) {
  const raw = typeof text === 'string' ? text : String(text ?? '')
  const source = unwrapOuterMarkdownFence(preprocessAiMarkdown(raw))

  return (
    <div
      className={`min-w-0 max-w-full wrap-break-word text-base text-slate-800 dark:text-slate-200 ${className}`}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={components}>
        {source}
      </ReactMarkdown>
    </div>
  )
}
