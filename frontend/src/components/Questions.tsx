import { useState } from "react"
import type { ClarificationQuestion } from "../types"
import { formatQuestions } from "../utils/formatQuestions"

interface QuestionsProps {
    questions: ClarificationQuestion[]
    resolvedIds: string[]
    onToggle: (id: string) => void
    onUpdate: (updated: ClarificationQuestion) => void
}

export default function Questions({
    questions,
    resolvedIds,
    onToggle,
    onUpdate
}: QuestionsProps) {

    const pendingCount = questions.filter(
        question => !resolvedIds.includes(question.id)
    ).length

    const [draft, setDraft] =
    useState<ClarificationQuestion | null>(null)

    const [copyStatus, setCopyStatus] = useState<
    "idle" | "copied" | "error"
>("idle")

    function saveQuestion() {

    if (!draft || !draft.question.trim()) {
        return
    }

    onUpdate({
        ...draft,
        question: draft.question.trim()
    })

    setDraft(null)
}

async function copyQuestions() {

    const text = formatQuestions(
        questions,
        resolvedIds
    )

    if (!text) {
        return
    }

    try {

        await navigator.clipboard.writeText(text)

        setCopyStatus("copied")

    } catch {

        setCopyStatus("error")
    }

    setTimeout(() => {
        setCopyStatus("idle")
    }, 3000)
}
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">

                <h2 className="text-xl font-semibold text-slate-900">
                    Questions for the client
                </h2>

                <span className="text-sm font-medium text-amber-700">
                    {pendingCount} pending
                </span>

            </div>

            <div className="space-y-4">

                {questions.map((question, index) => (

                    <div
                        key={question.id}
                        className="rounded-xl border border-slate-200 p-4"
                    >

                        <div className="flex items-center justify-between gap-2">

                            <span className="text-sm font-medium text-slate-500">
                                Question {index + 1}
                            </span>

                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-600">
                                {question.priority} priority
                            </span>

                        </div>

                        {draft?.id === question.id ? (

    <div className="mt-3">

        <textarea
            aria-label="Edit clarification question"
            rows={4}
            maxLength={500}
            value={draft.question}
            onChange={event =>
                setDraft({
                    ...draft,
                    question: event.target.value
                })
            }
            className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-teal-600"
        />

        <div className="mt-3 flex justify-end gap-3">

            <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
                Cancel
            </button>

            <button
                type="button"
                onClick={saveQuestion}
                disabled={!draft.question.trim()}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
            >
                Save
            </button>

        </div>

    </div>

) : (

    <div>

        <p className="mt-3 leading-7 text-slate-800">
            {question.question}
        </p>

        <button
            type="button"
            onClick={() => setDraft(question)}
            disabled={draft !== null}
            className="mt-2 text-sm font-semibold text-teal-700 hover:text-teal-900 disabled:opacity-40"
        >
            Edit question
        </button>

    </div>

)}

                        <label className="mt-4 flex cursor-pointer items-center gap-2">

                            <input
                                type="checkbox"
                                checked={resolvedIds.includes(question.id)}
                                onChange={() => onToggle(question.id)}
                                className="h-4 w-4 accent-teal-700"
                            />

                            <span className="text-sm text-slate-600">
                                Resolved
                            </span>

                        </label>

                    </div>

                ))}

            </div>

            {questions.length === 0 && (

                <p className="text-sm text-slate-500">
                    No clarification questions identified.
                </p>

            )}

            {questions.length > 0 && (

    <div className="mt-5 border-t border-slate-200 pt-5">

        <button
            type="button"
            onClick={copyQuestions}
            disabled={pendingCount === 0 || draft !== null}
            className={`w-full rounded-xl border px-4 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                copyStatus === "copied"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : copyStatus === "error"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-teal-600 text-teal-700 hover:bg-teal-50"
            }`}
        >

            {pendingCount === 0
                ? "All questions resolved ✓"
                : copyStatus === "copied"
                ? "Questions copied ✓"
                : copyStatus === "error"
                ? "Copy failed"
                : "Copy pending questions"}

        </button>

    </div>

)}
        </section>
    )
}