import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { CreateSessionPayload } from '../model/sessionStore'

const initialValues: CreateSessionPayload = {
  title: '',
  initialThought: '',
  questionReason: '',
  aiAnswer: '',
  adoptedPoints: '',
  refutedPoints: '',
  finalThought: '',
}

const requiredFields = [
  'title',
  'initialThought',
  'questionReason',
  'aiAnswer',
  'adoptedPoints',
  'finalThought',
] as const satisfies readonly (keyof CreateSessionPayload)[]

function isValid(values: CreateSessionPayload): boolean {
  return requiredFields.every((field) => values[field].trim().length > 0)
}

interface SessionFormProps {
  onSubmit: (payload: CreateSessionPayload) => void
}

export default function SessionForm({ onSubmit }: SessionFormProps) {
  const [form, setForm] = useState<CreateSessionPayload>(initialValues)

  const canSubmit = isValid(form)

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = event.target
    const key = name as keyof CreateSessionPayload
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!canSubmit) return
    onSubmit(form)
    setForm(initialValues)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <h2 className="text-base font-semibold sm:text-lg">새 사고 기록 만들기</h2>
      <Field
        label="기록 제목"
        name="title"
        value={form.title}
        onChange={handleChange}
        placeholder="예: 미분 개념 질문 분석"
      />
      <Field
        label="처음 내 생각"
        name="initialThought"
        value={form.initialThought}
        onChange={handleChange}
        textarea
      />
      <Field
        label="왜 이 질문을 했는지"
        name="questionReason"
        value={form.questionReason}
        onChange={handleChange}
        textarea
      />
      <Field
        label="AI 답변 요약"
        name="aiAnswer"
        value={form.aiAnswer}
        onChange={handleChange}
        textarea
      />
      <Field
        label="AI 답변 중 채택한 부분"
        name="adoptedPoints"
        value={form.adoptedPoints}
        onChange={handleChange}
        textarea
      />
      <Field
        label="수정/반박한 부분 (선택)"
        name="refutedPoints"
        value={form.refutedPoints}
        onChange={handleChange}
        textarea
      />
      <Field
        label="최종 내 생각"
        name="finalThought"
        value={form.finalThought}
        onChange={handleChange}
        textarea
      />
      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        기록 저장하기
      </button>
    </form>
  )
}

interface FieldProps {
  label: string
  name: keyof CreateSessionPayload
  value: string
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  placeholder?: string
  textarea?: boolean
}

function Field({ label, name, value, onChange, placeholder, textarea = false }: FieldProps) {
  const commonProps = {
    name,
    value,
    onChange,
    placeholder,
    className:
      'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100',
  }

  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {textarea ? (
        <textarea {...commonProps} rows={4} />
      ) : (
        <input {...commonProps} type="text" />
      )}
    </label>
  )
}
