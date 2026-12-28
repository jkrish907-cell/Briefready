import type {
    AnalysisResponse,
    RequirementStatus
} from "../types"

export function formatBrief(
    analysis: AnalysisResponse,
    completedIds: string[],
    resolvedIds: string[]
): string {

    const lines: string[] = []

    lines.push("PROJECT BRIEF")
    lines.push("=============")
    lines.push("")

    lines.push("ORIGINAL CLIENT REQUEST")
    lines.push(`"${analysis.message}"`)
    lines.push("")

        const sections: {
        status: RequirementStatus
        heading: string
    }[] = [
        {
            status: "confirmed",
            heading: "CONFIRMED REQUIREMENTS"
        },
        {
            status: "unclear",
            heading: "UNCLEAR REQUIREMENTS"
        },
        {
            status: "missing",
            heading: "MISSING DECISIONS"
        },
        {
            status: "conflict",
            heading: "CONFLICTING REQUIREMENTS"
        },
        {
            status: "excluded",
            heading: "OUT OF SCOPE"
        }
    ]

        for (const section of sections) {

        const requirements = analysis.requirements.filter(
            req => req.status === section.status
        )

        lines.push(section.heading)

        if (requirements.length === 0) {
            lines.push("None identified.")
            lines.push("")
            continue
        }

        requirements.forEach((req, index) => {

            lines.push(`${index + 1}. ${req.title}`)

            lines.push(`   ${req.description}`)

            if (["unclear", "missing", "conflict"].includes(req.status)) {
                lines.push("   To be confirmed with the client")
            }

            lines.push(
                `   Owner: ${req.owner.role} (${req.owner.assignment})`
            )

            if (req.source === "manual_edit") {
                lines.push("   Manually edited")
            }

            req.evidence.forEach(evidence => {

                if (evidence.verified) {
                    lines.push(
                        evidence.message_id === analysis.message_id
                            ? `   Original quote: "${evidence.quote}"`
                            : `   Later client quote: "${evidence.quote}"`
                    )
                }
            })

            lines.push("")
        })
    }
        lines.push("DELIVERABLES CHECKLIST")

    const deliverables = analysis.requirements.filter(
        req => req.is_deliverable
    )

    if (deliverables.length === 0) {
        lines.push("No deliverables identified.")
    }

    deliverables.forEach(req => {

        const checkbox = completedIds.includes(req.id)
            ? "[x]"
            : "[ ]"

        lines.push(`${checkbox} ${req.title}`)
    })

    lines.push("")
        lines.push("QUESTIONS FOR THE CLIENT")

    if (analysis.questions.length === 0) {
        lines.push("No questions identified.")
    }

    analysis.questions.forEach((question, index) => {

        const status = resolvedIds.includes(question.id)
            ? "Resolved"
            : "Pending"

        lines.push(
            `${index + 1}. [${status}] ${question.question}`
        )
    })

    lines.push("")

        if (analysis.warnings.length > 0) {

        lines.push("REVIEW NOTES")

        analysis.warnings.forEach(warning => {
            lines.push(`- ${warning}`)
        })

        lines.push("")
    }

    lines.push("Prepared with BriefReady")

    return lines.join("\n")
}