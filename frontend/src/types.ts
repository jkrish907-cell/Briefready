export type RequirementStatus =
    | "confirmed"
    | "unclear"
    | "missing"
    | "conflict"
    | "excluded"

export type OwnerRole =
    | "client"
    | "freelancer"
    | "shared"
    | "unassigned"

export type AssignmentType =
    | "explicit"
    | "suggested"
    | "manual"

export type RequirementSource =
    | "ai_extracted"
    | "manual_add"
    | "manual_edit"
    | "client_update"

export type Priority =
    | "high"
    | "medium"
    | "low"



export interface Evidence {
    message_id: string
    quote: string
    start: number | null
    end: number | null
    verified: boolean
}

export interface Owner {
    role: OwnerRole
    assignment: AssignmentType
}

export interface Requirement {
    id: string
    title: string
    description: string
    status: RequirementStatus
    source: RequirementSource
    evidence: Evidence[]
    owner: Owner
    is_deliverable: boolean
    requires_review: boolean
    review_reasons: string[]
}

export interface ClarificationQuestion {
    id: string
    question: string
    requirement_ids: string[]
    priority: Priority
    resolved: boolean
}

export interface AnalyzeRequest {
    message: string
}

export interface AnalysisResponse {
    analysis_id: string
    message_id: string
    message: string
    requirements: Requirement[]
    questions: ClarificationQuestion[]
    warnings: string[]
}

export type ProposalKind =
    | "addition"
    | "modification"
    | "conflict"
    | "already_included"

export interface Proposal {
    id: string
    kind: ProposalKind
    requirement_id: string | null
    title: string
    description: string
    status: RequirementStatus
    evidence: Evidence
    review_note: string | null
}

export interface ProposeRequest {
    mode: "reply" | "scope"
    message: string
    question: string
    requirements: Pick<Requirement, "id" | "title" | "description" | "status">[]
}

export interface ProposeResponse {
    message_id: string
    message: string
    proposals: Proposal[]
    warnings: string[]
}
