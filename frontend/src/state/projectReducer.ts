import type {
    AnalysisResponse,
    ClarificationQuestion,
    Requirement
} from "../types"

export interface Version {
    id: string
    name: string
    createdAt: string
    agreed: boolean
    analysis: AnalysisResponse
}

export interface Project {
    schemaVersion: 1
    id: string
    name: string
    updatedAt: string
    message: string
    analysis: AnalysisResponse | null
    completedIds: string[]
    versions: Version[]
}

export type ProjectAction =
    | { type: "message_changed"; message: string }
    | { type: "project_renamed"; name: string }
    | { type: "analysis_received"; analysis: AnalysisResponse }
    | { type: "requirement_updated"; requirement: Requirement }
    | { type: "requirement_removed"; id: string }
    | { type: "question_updated"; question: ClarificationQuestion }
    | { type: "deliverable_toggled"; id: string }
    | { type: "version_saved"; name: string }
    | { type: "version_agreed"; id: string }
    | { type: "version_restored"; id: string }
    | { type: "project_opened"; project: Project }

export const DEFAULT_NAME = "Untitled project"

// A project nobody has put anything into yet.
export function isBlank(project: Project): boolean {
    return (
        project.name === DEFAULT_NAME &&
        !project.message &&
        !project.analysis &&
        project.versions.length === 0
    )
}

export function createProject(): Project {
    return {
        schemaVersion: 1,
        id: crypto.randomUUID(),
        name: DEFAULT_NAME,
        updatedAt: new Date().toISOString(),
        message: "",
        analysis: null,
        completedIds: [],
        versions: []
    }
}

export function projectReducer(
    state: Project,
    action: ProjectAction
): Project {
    const now = new Date().toISOString()

    switch (action.type) {

        case "project_opened":
            return action.project

        case "project_renamed":
            return { ...state, name: action.name, updatedAt: now }

        case "message_changed":
            return { ...state, message: action.message, updatedAt: now }

        case "analysis_received":
            return {
                ...state,
                analysis: action.analysis,
                completedIds: [],
                updatedAt: now
            }

        case "requirement_updated":
            if (!state.analysis) return state
            return {
                ...state,
                updatedAt: now,
                analysis: {
                    ...state.analysis,
                    requirements: state.analysis.requirements.map(req =>
                        req.id === action.requirement.id
                            ? action.requirement
                            : req
                    )
                }
            }

        case "requirement_removed":
            if (!state.analysis) return state
            return {
                ...state,
                updatedAt: now,
                completedIds: state.completedIds.filter(
                    id => id !== action.id
                ),
                analysis: {
                    ...state.analysis,
                    requirements: state.analysis.requirements.filter(
                        req => req.id !== action.id
                    ),
                    questions: state.analysis.questions.map(question => ({
                        ...question,
                        requirement_ids: question.requirement_ids.filter(
                            id => id !== action.id
                        )
                    }))
                }
            }

        case "question_updated":
            if (!state.analysis) return state
            return {
                ...state,
                updatedAt: now,
                analysis: {
                    ...state.analysis,
                    questions: state.analysis.questions.map(question =>
                        question.id === action.question.id
                            ? action.question
                            : question
                    )
                }
            }

        case "deliverable_toggled":
            return {
                ...state,
                updatedAt: now,
                completedIds: state.completedIds.includes(action.id)
                    ? state.completedIds.filter(id => id !== action.id)
                    : [...state.completedIds, action.id]
            }

        // Only one version can be the agreed one. Clicking it again clears it.
        case "version_agreed":
            return {
                ...state,
                updatedAt: now,
                versions: state.versions.map(version => ({
                    ...version,
                    agreed: version.id === action.id && !version.agreed
                }))
            }

        case "version_restored": {
            const found = state.versions.find(item => item.id === action.id)
            if (!found) return state
            return {
                ...state,
                updatedAt: now,
                message: found.analysis.message,
                analysis: found.analysis,
                completedIds: []
            }
        }

        case "version_saved":
            if (!state.analysis) return state
            return {
                ...state,
                updatedAt: now,
                versions: [
                    ...state.versions,
                    {
                        id: crypto.randomUUID(),
                        name: action.name,
                        createdAt: now,
                        agreed: false,
                        analysis: state.analysis
                    }
                ]
            }
    }
}
