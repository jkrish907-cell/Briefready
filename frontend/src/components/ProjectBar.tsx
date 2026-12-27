import { isBlank, type Project } from "../state/projectReducer"

interface ProjectBarProps {
    project: Project
    projects: Project[]
    disabled: boolean
    onRename: (name: string) => void
    onOpen: (id: string) => void
    onNew: () => void
    onDelete: () => void
}

export default function ProjectBar({
    project,
    projects,
    disabled,
    onRename,
    onOpen,
    onNew,
    onDelete
}: ProjectBarProps) {

    const field =
        "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none focus:border-teal-600 disabled:opacity-50"

    return (
        <section
            aria-label="Projects"
            className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
            <div className="grid gap-4 sm:grid-cols-2">

                <label className="text-sm font-semibold text-slate-800">
                    Project name
                    <input
                        type="text"
                        maxLength={80}
                        value={project.name}
                        disabled={disabled}
                        onFocus={event => event.target.select()}
                        onChange={event => onRename(event.target.value)}
                        className={`${field} mt-1 font-normal`}
                    />
                </label>

                <label className="text-sm font-semibold text-slate-800">
                    Saved projects
                    <select
                        value={project.id}
                        disabled={disabled}
                        onChange={event => onOpen(event.target.value)}
                        className={`${field} mt-1 font-normal`}
                    >
                        {projects.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name.trim() || "Untitled project"}
                                {" ("}
                                {new Date(item.updatedAt).toLocaleString()}
                                {")"}
                            </option>
                        ))}
                    </select>
                </label>

            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                <p className="text-xs text-slate-500">
                    Saved automatically in this browser only.
                </p>

                <div className="flex gap-4">
                    <button
                        type="button"
                        onClick={onNew}
                        disabled={disabled || isBlank(project)}
                        className="text-sm font-semibold text-teal-700 hover:text-teal-900 disabled:opacity-40"
                    >
                        New project
                    </button>
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={disabled || isBlank(project)}
                        className="text-sm font-semibold text-slate-500 hover:text-red-600 disabled:opacity-40"
                    >
                        Delete project
                    </button>
                </div>

            </div>
        </section>
    )
}
