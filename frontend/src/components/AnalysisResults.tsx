import { useState } from "react"

import RequirementCard from "./RequirementCard"
import StatCard from "./StatCard"
import Deliverables from "./Deliverables"
import Questions from "./Questions"
import { formatBrief } from "../utils/formatBrief"
import type {
    AnalysisResponse,
    Requirement,
    RequirementStatus,
    ClarificationQuestion
} from "../types"

type FilterStatus = RequirementStatus | "all"

const filters: FilterStatus[] = [
    "all",
    "confirmed",
    "unclear",
    "missing",
    "conflict",
    "excluded"
]
interface AnalysisResultsProps {
    analysis: AnalysisResponse
    onRequirementUpdate: (updated: Requirement) => void
    onQuestionUpdate: (updated: ClarificationQuestion) => void
}

export default function AnalysisResults({
    analysis,
    onRequirementUpdate,
    onQuestionUpdate
}: AnalysisResultsProps) {

    const [activeFilter, setActiveFilter] =
    useState<FilterStatus>("all")
    const [completedIds, setCompletedIds] =
    useState<string[]>([])

    const [resolvedIds, setResolvedIds] = useState<string[]>(
    () => analysis.questions
        .filter(question => question.resolved)
        .map(question => question.id)
)
    const totalRequirements = analysis.requirements.length

    const confirmedCount = analysis.requirements.filter(
        req => req.status === "confirmed"
    ).length

    const reviewCount = analysis.requirements.filter(
        req => ["unclear", "missing", "conflict"].includes(req.status)
    ).length

    const deliverableCount = analysis.requirements.filter(
        req => req.is_deliverable
    ).length

    const questionCount = analysis.questions.length

    const filteredRequirements =
    activeFilter === "all"
        ? analysis.requirements
        : analysis.requirements.filter(
            req => req.status === activeFilter
        )
    const [copyStatus, setCopyStatus] = useState<
    "idle" | "copied" | "error"
>("idle")

    function getFilterCount(filter: FilterStatus): number {

    if (filter === "all") {
        return totalRequirements
    }

    return analysis.requirements.filter(
        req => req.status === filter
    ).length
}

function toggleDeliverable(id: string) {

    setCompletedIds(previous => {

        if (previous.includes(id)) {

            return previous.filter(
                itemId => itemId !== id
            )
        }

        return [...previous, id]
    })
}

function toggleQuestion(id: string) {

    setResolvedIds(previous => {

        if (previous.includes(id)) {

            return previous.filter(
                itemId => itemId !== id
            )
        }

        return [...previous, id]

    })
}
function saveRequirement(updated: Requirement) {

    if (!updated.is_deliverable) {

        setCompletedIds(previous =>
            previous.filter(id => id !== updated.id)
        )
    }

    onRequirementUpdate(updated)
}

async function copyBrief() {

    const text = formatBrief(
        analysis,
        completedIds,
        resolvedIds
    )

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
        <section className="mt-10">

            <div className="mb-6">

                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

    <div>

        <h2 className="text-2xl font-bold text-slate-900">
            Your project brief ({totalRequirements})
        </h2>

        <p className="mt-2 text-sm text-slate-500">
            Review and edit your brief before sharing.
        </p>

    </div>

    <button
        type="button"
        onClick={copyBrief}
        className={`rounded-xl px-5 py-3 text-sm font-semibold text-white transition-colors ${
            copyStatus === "copied"
                ? "bg-emerald-600"
                : copyStatus === "error"
                ? "bg-red-600"
                : "bg-teal-700 hover:bg-teal-800"
        }`}
    >

        {copyStatus === "copied"
            ? "Copied ✓"
            : copyStatus === "error"
            ? "Copy failed"
            : "Copy brief"}

    </button>

</div>

                <p className="mt-2 text-sm text-slate-500">
                    Review the extracted requirements before
                    sharing them with your client.
                </p>

            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

                <h3 className="mb-3 font-semibold text-slate-800">
                    Original client request
                </h3>

                <blockquote className="whitespace-pre-wrap break-words border-l-4 border-teal-600 pl-4 leading-7 text-slate-600">
                    {analysis.message}
                </blockquote>

            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">

    <StatCard
        label="Confirmed"
        count={confirmedCount}
        color="text-emerald-700"
    />

    <StatCard
        label="Needs clarification"
        count={reviewCount}
        color="text-amber-600"
    />

    <StatCard
        label="Deliverables"
        count={deliverableCount}
        color="text-teal-700"
    />

    <StatCard
        label="Questions"
        count={questionCount}
        color="text-blue-700"
    />

</div>

<div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">

    <Deliverables
        requirements={analysis.requirements}
        completedIds={completedIds}
        onToggle={toggleDeliverable}
    />

<Questions
    questions={analysis.questions}
    resolvedIds={resolvedIds}
    onToggle={toggleQuestion}
    onUpdate={onQuestionUpdate}
/>

</div>

<div className="mt-10">

    <h2 className="mb-5 text-2xl font-bold text-slate-900">
        Project requirements
    </h2>

    <div className="mb-6 flex flex-wrap gap-2">

    {filters.map(filter => (

        <button
            key={filter}
            type="button"
            onClick={() => setActiveFilter(filter)}
            aria-pressed={activeFilter === filter}
            className={`rounded-full border px-4 py-2 text-sm font-medium capitalize transition-colors ${
                activeFilter === filter
                    ? "border-teal-700 bg-teal-700 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            }`}
        >
            {filter} ({getFilterCount(filter)})
        </button>

    ))}

</div>
<div className="space-y-4">

    {filteredRequirements.length > 0 ? (

        filteredRequirements.map(requirement => (

            <RequirementCard
    key={requirement.id}
    requirement={requirement}
    onUpdate={saveRequirement}
/>

        ))

    ) : (

        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">

            <p className="font-medium text-slate-500">

                {activeFilter === "all"
                    ? "No requirements were identified."
                    : `No requirements found in the ${activeFilter} category.`}

            </p>

            {activeFilter !== "all" && (

                <button
                    type="button"
                    onClick={() => setActiveFilter("all")}
                    className="mt-3 text-sm font-semibold text-teal-700 hover:text-teal-900"
                >
                    Show all requirements
                </button>

            )}

        </div>

    )}

</div>


</div>
        </section>
    )
}