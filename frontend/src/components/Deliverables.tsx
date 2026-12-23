import type { Requirement } from "../types"

interface DeliverablesProps {
    requirements: Requirement[]
    completedIds: string[]
    onToggle: (id: string) => void
}

export default function Deliverables({
    requirements,
    completedIds,
    onToggle
}: DeliverablesProps) {

    const deliverables = requirements.filter(
        req => req.is_deliverable
    )

    const completedCount = deliverables.filter(
        req => completedIds.includes(req.id)
    ).length

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-5 flex items-center justify-between">

                <h2 className="text-xl font-semibold text-slate-900">
                    Deliverables
                </h2>

                <span className="text-sm font-medium text-teal-700">
                    {completedCount} / {deliverables.length} completed
                </span>

            </div>

            <div className="space-y-3">

                {deliverables.map(req => (

                    <label
                        key={req.id}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50"
                    >

                        <input
                            type="checkbox"
                            checked={completedIds.includes(req.id)}
                            onChange={() => onToggle(req.id)}
                            className="h-5 w-5 accent-teal-700"
                        />

                        <span
                            className={
                                completedIds.includes(req.id)
                                    ? "text-slate-400 line-through"
                                    : "text-slate-800"
                            }
                        >
                            {req.title}
                        </span>

                    </label>

                ))}

            </div>

            {deliverables.length === 0 && (

                <p className="text-sm text-slate-500">
                    No confirmed deliverables identified.
                </p>

            )}

        </section>
    )
}