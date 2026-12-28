import type {
    AnalysisResponse,
    ClarificationQuestion,
    ProposeResponse,
    Requirement
} from "../types"

export interface Version {
    id: string
    name: string
    createdAt: string
    agreed: boolean
    analysis: AnalysisResponse
}

// A later client message, kept so its quotations can be traced.
export interface FollowUp {
    id: string
    mode: "reply" | "scope"
    text: string
    receivedAt: string
}

// Suggestions waiting for the user's decision.
export interface Review {
    mode: "reply" | "scope"
    questionId: string | null
    response: ProposeResponse
    // The requirements as they were when the suggestions were requested.
    base: Requirement[]
    decisions: Record<string, "accepted" | "rejected">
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
    followUps?: FollowUp[]
    review?: Review | null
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
    | {
        type: "review_received"
        projectId: string
        analysisId: string
        review: Review
    }
    | { type: "proposal_decided"; id: string; accept: boolean }
    | { type: "review_cleared" }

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

// True if the requirement was edited or removed after the suggestion was made.
export function isOutdated(
    review: Review,
    requirements: Requirement[],
    requirementId: string | null
): boolean {
    if (!requirementId) return false
    const before = review.base.find(item => item.id === requirementId)
    const current = requirements.find(item => item.id === requirementId)
    return !current || JSON.stringify(before) !== JSON.stringify(current)
}

function decideProposal(state: Project, id: string, accept: boolean): Project {
    const { review, analysis } = state
    if (!review || !analysis || review.decisions[id]) return state

    const proposal = review.response.proposals.find(item => item.id === id)
    if (!proposal) return state

    const decided: Project = {
        ...state,
        updatedAt: new Date().toISOString(),
        review: {
            ...review,
            decisions: { ...review.decisions, [id]: accept ? "accepted" : "rejected" }
        }
    }

    if (!accept) return decided
    if (proposal.kind === "already_included") return state
    if (isOutdated(review, analysis.requirements, proposal.requirement_id)) return state

    const old = analysis.requirements.find(item => item.id === proposal.requirement_id)
    const confirmed = proposal.status === "confirmed"

    // For a missing or excluded item, "client" meant who had decided it,
    // not who does the work once it is wanted.
    const reassign = !old || old.status === "missing" || old.status === "excluded"

    const next: Requirement = {
        id: old?.id ?? `req_${crypto.randomUUID()}`,
        title: proposal.title,
        description: proposal.description,
        status: proposal.status,
        source: "client_update",
        // Earlier quotations stay. The new one is added beside them.
        evidence: [...(old?.evidence ?? []), proposal.evidence],
        owner: reassign
            ? { role: "unassigned", assignment: "suggested" }
            : old.owner,
        is_deliverable: confirmed && (reassign || old.owner.role !== "client"),
        requires_review: false,
        review_reasons: []
    }

    // A clear, accepted answer closes the question it replied to.
    const settles = confirmed || proposal.status === "excluded"

    const questions = analysis.questions.map(question =>
        settles && question.id === review.questionId
            ? { ...question, resolved: true }
            : question
    )

    // Anything still uncertain needs an open question, so it can be followed up.
    const asked = questions.some(question =>
        !question.resolved && question.requirement_ids.includes(next.id)
    )

    if (!settles && !asked) {
        questions.push({
            id: `q_${crypto.randomUUID()}`,
            question: `Can you confirm the details of "${next.title}"?`,
            requirement_ids: [next.id],
            priority: "high",
            resolved: false
        })
    }

    return {
        ...decided,
        completedIds: state.completedIds.filter(item => item !== next.id),
        analysis: {
            ...analysis,
            requirements: old
                ? analysis.requirements.map(item => item.id === old.id ? next : item)
                : [...analysis.requirements, next],
            questions
        }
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

        case "review_received":
            // Ignore a late answer if the user has moved on.
            if (
                state.id !== action.projectId ||
                state.analysis?.analysis_id !== action.analysisId
            ) {
                return state
            }
            return {
                ...state,
                updatedAt: now,
                review: action.review,
                followUps: [
                    ...(state.followUps ?? []),
                    {
                        id: action.review.response.message_id,
                        mode: action.review.mode,
                        text: action.review.response.message,
                        receivedAt: now
                    }
                ]
            }

        case "proposal_decided":
            return decideProposal(state, action.id, action.accept)

        case "review_cleared":
            return { ...state, review: null, updatedAt: now }

        case "project_renamed":
            return { ...state, name: action.name, updatedAt: now }

        case "message_changed":
            return { ...state, message: action.message, updatedAt: now }

        case "analysis_received":
            return {
                ...state,
                analysis: action.analysis,
                completedIds: [],
                review: null,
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
                completedIds: [],
                review: null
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
