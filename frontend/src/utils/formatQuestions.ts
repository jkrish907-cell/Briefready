import type { ClarificationQuestion } from "../types"

export function formatQuestions(
    questions: ClarificationQuestion[],
    resolvedIds: string[]
): string {

    const pendingQuestions = questions.filter(
        question => !resolvedIds.includes(question.id)
    )

    if (pendingQuestions.length === 0) {
        return ""
    }

    const lines: string[] = []

    lines.push("Hi,")
    lines.push("")

    lines.push(
        "Before we proceed with the project, I would like to clarify a few details:"
    )

    lines.push("")

    pendingQuestions.forEach((question, index) => {

        lines.push(
            `${index + 1}. ${question.question}`
        )

        lines.push("")
    })

    lines.push(
        "Your answers will help me finalise the project scope and prepare an accurate estimate."
    )

    lines.push("")
    lines.push("Thank you!")

    return lines.join("\n")
}