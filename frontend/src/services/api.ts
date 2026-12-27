import type {
    AnalyzeRequest,
    AnalysisResponse,
    ProposeRequest,
    ProposeResponse
} from "../types"

const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8000"
).replace(/\/+$/, "")

export async function analyzeMessage(
    message: string
): Promise<AnalysisResponse> {

    const payload: AnalyzeRequest = {
        message: message.trim()
    }

    const response = await fetch(
        `${API_BASE_URL}/api/analyze`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(payload),

            signal: AbortSignal.timeout(120000)
        }
    )

    if (!response.ok) {

        const errorData = await response.json()
            .catch(() => null)

        throw new Error(
            typeof errorData?.detail === "string"
                ? errorData.detail
                : `Request failed with status ${response.status}`
        )
    }

    const data: AnalysisResponse = await response.json()

    return data
}

export async function checkServer(): Promise<boolean> {
    try {
        const response = await fetch(`${API_BASE_URL}/health`, {
            signal: AbortSignal.timeout(10000)
        })
        return response.ok
    } catch {
        return false
    }
}
export async function requestProposals(
    payload: ProposeRequest
): Promise<ProposeResponse> {
    const response = await fetch(`${API_BASE_URL}/api/propose`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(120000)
    })

    if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(
            typeof errorData?.detail === "string"
                ? errorData.detail
                : `Request failed with status ${response.status}`
        )
    }

    return await response.json()
}
