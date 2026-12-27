import { useState } from "react"

import type {
    Requirement,
    RequirementStatus
} from "../types"


interface RequirementCardProps {
    requirement: Requirement
    onUpdate: (updated: Requirement) => void
    onRemove: (id: string) => void
    originalMessageId: string
}

const statusStyles: Record<RequirementStatus, string> = {

    confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",

    unclear: "bg-amber-50 text-amber-700 border-amber-200",

    missing: "bg-blue-50 text-blue-700 border-blue-200",

    conflict: "bg-red-50 text-red-700 border-red-200",

    excluded: "bg-slate-100 text-slate-600 border-slate-200"
}

export default function RequirementCard({
    requirement,
    onUpdate,
    onRemove,
    originalMessageId
}: RequirementCardProps) {

    const [isEditing, setIsEditing] = useState(false)

    const [draft, setDraft] =
        useState<Requirement>(requirement)

    const isValid =
        draft.title.trim().length > 0 &&
        draft.description.trim().length > 0

    function startEditing() {
        setDraft(requirement)
        setIsEditing(true)
    }
    
function cancelEditing() {

    setDraft(requirement)

    setIsEditing(false)
}

function saveChanges() {

    if (!isValid) {
    return
}
    if (!draft.title.trim() || !draft.description.trim()) {
        return
    }

    const updated: Requirement = {
        ...draft,

        title: draft.title.trim(),

        description: draft.description.trim(),

        source: "manual_edit",

        is_deliverable:
            draft.status === "confirmed" &&
            draft.owner.role !== "client" &&
            draft.is_deliverable,

        requires_review: true
    }

    onUpdate(updated)

    setIsEditing(false)
}

if (isEditing) {

    return (
        <article className="rounded-2xl border-2 border-teal-600 bg-white p-6 shadow-sm">

            <h3 className="mb-5 text-lg font-semibold text-slate-900">
                Edit requirement
            </h3>

            <div className="space-y-5">

                <label className="block">

                    <span className="mb-2 block text-sm font-medium text-slate-700">
                        Requirement title
                    </span>

                    <input
                        type="text"
                        value={draft.title}
                        maxLength={150}
                        onChange={event =>
                            setDraft({
                                ...draft,
                                title: event.target.value
                            })
                        }
                        className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-teal-600"
                    />

                </label>

                <label className="block">

                    <span className="mb-2 block text-sm font-medium text-slate-700">
                        Description
                    </span>

                    <textarea
                        rows={4}
                        maxLength={2000}
                        value={draft.description}
                        onChange={event =>
                            setDraft({
                                ...draft,
                                description: event.target.value
                            })
                        }
                        className="w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-teal-600"
                    />

                </label>

                <label className="block">

    <span className="mb-2 block text-sm font-medium text-slate-700">
        Status
    </span>

    <select
        value={draft.status}
        onChange={event => {

            const newStatus =
                event.target.value as RequirementStatus

            setDraft({
                ...draft,

                status: newStatus,

                is_deliverable:
                    newStatus === "confirmed"
                        ? draft.is_deliverable
                        : false
            })
        }}
        className="w-full rounded-xl border border-slate-300 bg-white p-3 outline-none focus:border-teal-600"
    >

        <option value="confirmed">Confirmed</option>
        <option value="unclear">Unclear</option>
        <option value="missing">Missing</option>
        <option value="conflict">Conflict</option>
        <option value="excluded">Excluded</option>

    </select>

</label>

                <label className="flex items-center gap-3">

    <input
        type="checkbox"
        checked={draft.is_deliverable}
        disabled={
            draft.status !== "confirmed" ||
            draft.owner.role === "client"
        }
        onChange={event =>
            setDraft({
                ...draft,
                is_deliverable: event.target.checked
            })
        }
        className="h-5 w-5 accent-teal-700"
    />

    <span className="text-sm text-slate-700">
        Include in deliverables checklist
    </span>

</label>

            </div>

            <div className="mt-6 flex justify-end gap-3">

    <button
        type="button"
        onClick={cancelEditing}
        className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
    >
        Cancel
    </button>

    <button
        type="button"
        onClick={saveChanges}
        disabled={!isValid}
        className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
    >
        Save changes
    </button>

</div>

        </article>
    )
}

    return (
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3">

                <h3 className="text-lg font-semibold text-slate-900">
                    {requirement.title}
                </h3>

                <span
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${statusStyles[requirement.status]}`}
                >
                    {requirement.status}
                </span>

            </div>

            <p className="mt-3 leading-7 text-slate-600">
                {requirement.description}
            </p>

            <button
    type="button"
    onClick={startEditing}
    className="mt-3 text-sm font-semibold text-teal-700 hover:text-teal-900"
>
    Edit requirement
</button>
<button
    type="button"
    onClick={() => {
        if (window.confirm(`Remove "${requirement.title}" from the brief?`)) {
            onRemove(requirement.id)
        }
    }}
    className="ml-5 mt-3 text-sm font-semibold text-slate-500 hover:text-red-600"
>
    Remove
</button>
{requirement.source === "client_update" && (
    <p className="mt-2 text-xs font-medium text-blue-700">
        Updated from a client message that you accepted
    </p>
)}
{requirement.source === "manual_edit" && (

    <p className="mt-2 text-xs font-medium text-blue-700">
        Manually edited · Review against the original quotation
    </p>

)}
            <div className="mt-4 flex flex-wrap items-center gap-3">

                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700">

                    Owner:{" "}

                    <span className="font-medium capitalize">
                        {requirement.owner.role}
                    </span>

                </span>

                <span className="text-xs capitalize text-slate-500">
                    {requirement.owner.assignment}
                </span>

                {requirement.is_deliverable && (

                    <span className="rounded-lg bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-700">
                        Deliverable
                    </span>

                )}

            </div>
            {requirement.evidence.length > 0 ? (

                <div className="mt-5 rounded-xl bg-slate-50 p-4">

                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Evidence
                    </p>

                    {requirement.evidence.map((evidence, index) => (

                        <div key={index} className="mt-2">

                            <blockquote className="whitespace-pre-wrap break-words border-l-2 border-teal-600 pl-3 text-sm italic text-slate-700">
                                “{evidence.quote}”
                            </blockquote>

                            <p className="mt-2 text-xs text-slate-500">
                                {evidence.message_id === originalMessageId
                                    ? "From the original request"
                                    : "From a later client message"}
                            </p>

                            {evidence.verified && (

                                <p className="mt-2 text-xs font-medium text-emerald-700">
                                    ✓ Exact quotation verified
                                </p>

                            )}

                        </div>

                    ))}

                </div>

            ) : (

                <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">

                    {requirement.status === "missing"
                        ? "This decision was not specified in the original request."
                        : "No verified quotation is available. Review this requirement."}

                </div>

            )}
            {requirement.review_reasons.length > 0 && (

                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">

                    <p className="font-semibold text-amber-800">
                        Review required
                    </p>

                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-700">

                        {requirement.review_reasons.map((item, index) => (

                            <li key={index}>
                                {item}
                            </li>

                        ))}

                    </ul>

                </div>

            )}

        </article>
    )
}