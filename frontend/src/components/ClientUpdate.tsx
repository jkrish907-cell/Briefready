import { useState } from "react"
import type { AnalysisResponse, Proposal } from "../types"
import { isOutdated, type Review, type Version } from "../state/projectReducer"
import { requestProposals } from "../services/api"

interface ClientUpdateProps {
    analysis: AnalysisResponse
    agreed: Version | undefined
    review: Review | null
    onReceived: (review: Review) => void
    onDecide: (id: string, accept: boolean) => void
    onClear: () => void
}

const field =
    "mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-800 outline-none focus:border-teal-600"

const kinds: Record<Proposal["kind"], [string, string]> = {
    addition: ["Addition", "bg-emerald-50 text-emerald-700"],
    modification: ["Modification", "bg-amber-50 text-amber-700"],
    conflict: ["Conflict", "bg-red-50 text-red-700"],
    already_included: ["Already included", "bg-slate-100 text-slate-700"]
}

export default function ClientUpdate({
    analysis,
    agreed,
    review,
    onReceived,
    onDecide,
    onClear
}: ClientUpdateProps) {

    const [mode, setMode] = useState<"reply" | "scope">("reply")
    const [questionId, setQuestionId] = useState("")
    const [text, setText] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const openQuestions = analysis.questions.filter(question => !question.resolved)
    const question = openQuestions.find(item => item.id === questionId) ?? openQuestions[0]

    const pending = review
        ? review.response.proposals.filter(item => !review.decisions[item.id]).length
        : 0

    const ready = mode === "reply" ? !!question : !!agreed

    async function submit() {
        if (!text.trim() || loading || !ready) return

        if (pending > 0 && !window.confirm("Discard the suggestions you have not decided on?")) {
            return
        }

        // A reply concerns the question's requirements. A scope check
        // compares against the whole agreed version.
        const targets = mode === "reply"
            ? analysis.requirements.filter(item => question.requirement_ids.includes(item.id))
            : agreed!.analysis.requirements

        setLoading(true)
        setError(null)

        try {
            const response = await requestProposals({
                mode,
                message: text.trim(),
                question: mode === "reply" ? question.question : "",
                requirements: targets.map(({ id, title, description, status }) =>
                    ({ id, title, description, status }))
            })

            onReceived({
                mode,
                questionId: mode === "reply" ? question.id : null,
                response,
                base: analysis.requirements,
                decisions: {}
            })
            setText("")

        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong. Please retry.")
        } finally {
            setLoading(false)
        }
    }

    function tab(value: "reply" | "scope", label: string) {
        return (
            <button
                type="button"
                aria-pressed={mode === value}
                onClick={() => { setMode(value); setError(null) }}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${
                    mode === value
                        ? "border-teal-700 bg-teal-700 text-white"
                        : "border-slate-200 bg-white text-slate-600"
                }`}
            >
                {label}
            </button>
        )
    }

    return (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <h2 className="text-xl font-bold text-slate-900">Client updates</h2>

            <div className="mt-4 flex flex-wrap gap-2">
                {tab("reply", "Reply to a question")}
                {tab("scope", "Check a new message for scope changes")}
            </div>

            {mode === "reply" && (
                question ? (
                    <label className="mt-4 block text-sm font-semibold text-slate-800">
                        Question the client is answering
                        <select
                            value={question.id}
                            onChange={event => setQuestionId(event.target.value)}
                            className={field}
                        >
                            {openQuestions.map(item => (
                                <option key={item.id} value={item.id}>{item.question}</option>
                            ))}
                        </select>
                    </label>
                ) : (
                    <p className="mt-4 text-sm text-slate-500">There are no open questions.</p>
                )
            )}

            {mode === "scope" && (
                <p className="mt-4 text-sm text-slate-500">
                    {agreed
                        ? `Comparing against the agreed version "${agreed.name}".`
                        : "First save a version above and mark it agreed."}
                </p>
            )}

            <label className="mt-4 block text-sm font-semibold text-slate-800">
                {mode === "reply" ? "Client's reply" : "Client's new message"}
                <textarea
                    rows={4}
                    maxLength={10000}
                    value={text}
                    disabled={loading}
                    onChange={event => setText(event.target.value)}
                    className={field}
                />
            </label>

            <button
                type="button"
                onClick={submit}
                disabled={!text.trim() || loading || !ready}
                className="mt-3 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
                {loading ? "Checking..." : "Get suggestions"}
            </button>

            {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}

            {review && (
                <div className="mt-6 border-t border-slate-200 pt-5">

                    <h3 className="font-semibold text-slate-900">
                        Suggestions ({pending} to decide)
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Nothing changes until you accept it.
                    </p>

                    <blockquote className="mt-3 whitespace-pre-wrap break-words border-l-4 border-slate-300 pl-3 text-sm text-slate-600">
                        {review.response.message}
                    </blockquote>

                    {review.response.warnings.map((warning, index) => (
                        <p key={index} className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                            {warning}
                        </p>
                    ))}

                    {review.response.proposals.length === 0 && (
                        <p className="mt-3 text-sm text-slate-500">
                            No changes to the requirements were found.
                        </p>
                    )}

                    <ul className="mt-4 space-y-4">
                        {review.response.proposals.map(proposal => {
                            const decision = review.decisions[proposal.id]
                            const before = review.base.find(item => item.id === proposal.requirement_id)
                            const outdated = !decision &&
                                isOutdated(review, analysis.requirements, proposal.requirement_id)
                            const info = proposal.kind === "already_included"

                            return (
                                <li key={proposal.id} className="rounded-xl border border-slate-200 p-4 text-sm text-slate-700">

                                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${kinds[proposal.kind][1]}`}>
                                        {kinds[proposal.kind][0]}
                                    </span>

                                    {before && !info && (
                                        <p className="mt-3 text-slate-500">
                                            Now: <span className="font-medium">{before.title}</span> ({before.status}). {before.description}
                                        </p>
                                    )}

                                    <p className="mt-2">
                                        {info ? "" : "Proposed: "}
                                        <span className="font-medium">{proposal.title}</span> ({proposal.status}). {proposal.description}
                                    </p>

                                    <p className="mt-2 italic">“{proposal.evidence.quote}”</p>

                                    {proposal.review_note && (
                                        <p className="mt-2 text-amber-700">{proposal.review_note}</p>
                                    )}

                                    {outdated && (
                                        <p className="mt-2 text-amber-700">
                                            This requirement was changed or removed in your draft, so this suggestion can't be applied.
                                        </p>
                                    )}

                                    {decision ? (
                                        <p className="mt-3 font-semibold capitalize">{decision}</p>
                                    ) : (
                                        <div className="mt-3 flex gap-3">
                                            {!info && (
                                                <button
                                                    type="button"
                                                    disabled={outdated}
                                                    onClick={() => onDecide(proposal.id, true)}
                                                    className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white disabled:opacity-40"
                                                >
                                                    Accept
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => onDecide(proposal.id, false)}
                                                className="rounded-lg border border-slate-300 px-4 py-2"
                                            >
                                                {info ? "Dismiss" : "Reject"}
                                            </button>
                                        </div>
                                    )}
                                </li>
                            )
                        })}
                    </ul>

                    <button type="button" onClick={onClear} className="mt-4 text-sm font-semibold text-slate-500 hover:text-red-600">
                        Clear suggestions
                    </button>
                </div>
            )}
        </section>
    )
}
