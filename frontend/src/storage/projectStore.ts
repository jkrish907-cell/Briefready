import { createProject, isBlank, type Project } from "../state/projectReducer"

const KEY = "briefready.projects.v1"

interface Store {
    activeId: string
    projects: Project[]
}

// Saved data can be damaged or edited by hand, so check it before using it.
function isProject(value: unknown): value is Project {
    const project = value as Project | null
    return (
        !!project &&
        project.schemaVersion === 1 &&
        typeof project.id === "string" &&
        typeof project.message === "string" &&
        Array.isArray(project.completedIds) &&
        Array.isArray(project.versions) &&
        (project.analysis === null ||
            (Array.isArray(project.analysis?.requirements) &&
                Array.isArray(project.analysis?.questions)))
    )
}

function readStore(): Store {
    const empty: Store = { activeId: "", projects: [] }

    try {
        const raw = localStorage.getItem(KEY)
        if (!raw) return empty

        try {
            const data = JSON.parse(raw) as Store
            if (Array.isArray(data.projects) && data.projects.every(isProject)) {
                return data
            }
        } catch {
            // Not valid JSON: handled below.
        }

        // Keep a copy of unreadable data instead of silently overwriting it.
        localStorage.setItem(`${KEY}.unreadable`, raw)
        return empty
    } catch {
        return empty
    }
}

export function loadActiveProject(): Project {
    const store = readStore()
    return (
        store.projects.find(project => project.id === store.activeId) ??
        createProject()
    )
}

// Returns false when the browser refuses to store (full or blocked).
export function saveProject(project: Project): boolean {
    const store = readStore()
    const others = store.projects.filter(
        item => item.id !== project.id && !isBlank(item)
    )

    try {
        localStorage.setItem(
            KEY,
            JSON.stringify({ activeId: project.id, projects: [...others, project] })
        )
        return true
    } catch {
        return false
    }
}

export function listProjects(): Project[] {
    return readStore().projects
}

export function deleteProject(id: string): boolean {
    const store = readStore()
    const projects = store.projects.filter(project => project.id !== id)

    try {
        localStorage.setItem(
            KEY,
            JSON.stringify({ activeId: projects[0]?.id ?? "", projects })
        )
        return true
    } catch {
        return false
    }
}
