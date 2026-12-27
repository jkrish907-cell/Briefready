import { useState } from "react"
import type { AnalysisResponse, Requirement } from "../types"
import type { Version } from "../state/projectReducer"
import { compareRequirements } from "../utils/compareVersions"

interface VersionPanelProps {
    analysis: AnalysisResponse | null
    versions: Version[]
    onSave: (name: string) => void
    onAgree: (id: string) => void
    onRestore: (id: string) => void
}

const field =
    "rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-800 outline-none focus:border-teal-600"
const link = "text-sm font-semibold text-teal-700 hover:text-teal-900"

export default function VersionPanel({
    analysis,
    versions,
    onSave,
    onAgree,
    onRestore
}: VersionPanelProps) {

    const [name, setName] = useState("")
    const [fromId, setFromId] = useState("")
    const [toId, setToId] = useState("current")

    const choices = [
        ...versions.map(version => ({
            id: version.id,
            label: version.name,
            requirements: version.analysis.requirements
        })),
        ...(analysis
            ? [{ id: "current", label: "Current draft", requirements: analysis.requirements }]
            : [])
    ]

    const from = choices.find(item => item.id === fromId) ?? choices[0]
    const to = choices.find(item => item.id === toId) ?? choices[choices.length - 1]

    const result = from && to && from.id !== to.id
        ? compareRequirements(from.requirements, to.requirements)
        : null

    function save() {
        onSave(name.trim() || `Version ${versions.length + 1}`)
        setName("")
    }

    function restore(version: Version) {
        if (window.confirm(`Replace the current draft with "${version.name}"? Save the draft as a version first if you need it.`)) {
            onRestore(version.id)
        }
    }

    function list(title: string, color: string, items: Requirement[]) {
        return items.length > 0 && (
            <div>
                <h4 className={`font-semibold ${color}`}>{title} ({items.length})</h4>
                <ul className="mt-1 list-disc pl-5 text-sm text-slate-700">
                    {items.map(item => (
                        <li key={item.id}>{item.title} ({item.status})</li>
                    ))}
                </ul>
            </div>
        )
    }

    return (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <h2 className="text-xl font-bold text-slate-900">Versions</h2>

            {analysis && (
                <div className="mt-4 flex flex-wrap gap-3">
                    <input
                        type="text"
                        aria-label="Version name"
                        maxLength={60}
                        value={name}
                        onChange={event => setName(event.target.value)}
                        placeholder={`Version ${versions.length + 1}`}
                        className={field}
                    />
                    <button
                        type="button"
                        onClick={save}
                        className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                    >
                        Save version
                    </button>
                </div>
            )}

            {versions.length === 0 && (
                <p className="mt-3 text-sm text-slate-500">
                    No versions yet. Save one before making changes.
                </p>
            )}

            <ul className="mt-4 space-y-2">
                {versions.map(version => (
                    <li key={version.id} className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
                        <span className="font-semibold">{version.name}</span>
                        <span className="text-slate-500">
                            {new Date(version.createdAt).toLocaleString()} · {version.analysis.requirements.length} requirements
                        </span>
                        {version.agreed && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                                Agreed with client
                            </span>
                        )}
                        <button type="button" onClick={() => onAgree(version.id)} className={link}>
                            {version.agreed ? "Unmark agreed" : "Mark agreed"}
                        </button>
                        <button type="button" onClick={() => restore(version)} className={link}>
                            Restore
                        </button>
                    </li>
                ))}
            </ul>

            {versions.length > 0 && from && to && (
                <div className="mt-6 border-t border-slate-200 pt-5">

                    <div className="flex flex-wrap gap-4 text-sm font-semibold text-slate-800">
                        <label>
                            Compare{" "}
                            <select value={from.id} onChange={event => setFromId(event.target.value)} className={field}>
                                {choices.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                            </select>
                        </label>
                        <label>
                            with{" "}
                            <select value={to.id} onChange={event => setToId(event.target.value)} className={field}>
                                {choices.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                            </select>
                        </label>
                    </div>

                    <div className="mt-4 space-y-4">
                        {!result && (
                            <p className="text-sm text-slate-500">Choose two different entries to compare.</p>
                        )}

                        {result && result.added.length + result.removed.length + result.modified.length === 0 && (
                            <p className="text-sm text-slate-500">No differences in requirements.</p>
                        )}

                        {result && list("Added", "text-emerald-700", result.added)}
                        {result && list("Removed", "text-red-700", result.removed)}

                        {result && result.modified.length > 0 && (
                            <div>
                                <h4 className="font-semibold text-amber-700">Modified ({result.modified.length})</h4>
                                <ul className="mt-1 space-y-2 text-sm text-slate-700">
                                    {result.modified.map(change => (
                                        <li key={change.after.id}>
                                            <span className="font-semibold">{change.after.title}</span>
                                            {change.fields.map(item => (
                                                <div key={item.name}>
                                                    {item.name}: <s className="text-slate-500">{item.before}</s> → {item.after}
                                                </div>
                                            ))}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </section>
    )
}
