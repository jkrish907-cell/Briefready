import Header from "./components/Header"
import RequestInput from "./components/RequestInput"
import Footer from "./components/Footer"
import { useState } from "react"
import AnalysisResults from "./components/AnalysisResults"
import ServerStatus from "./components/ServerStatus"
import type {
    AnalysisResponse,
    Requirement,
    ClarificationQuestion
} from "./types"

import { analyzeMessage } from "./services/api"


export default function App() {

    const [message, setMessage] = useState<string>("")

    const [analysis, setAnalysis] =
        useState<AnalysisResponse | null>(null)
    const [loading, setLoading] = useState(false)

    const [error, setError] = useState<string | null>(null)

    const [analyzedMessage, setAnalyzedMessage] = useState("")

    const isStale = analysis !== null && message !== analyzedMessage
    
    async function handleAnalyze() {

    if (!message.trim() || loading) {
        return
    }

    if (analysis && !window.confirm("Replace the current brief and your edits?")) {
        return
    }

    setLoading(true)
    setError(null)

    try {
        const result = await analyzeMessage(message)
        setAnalysis(result)
        setAnalyzedMessage(message)

    } catch (err) {
        if (err instanceof Error) {
            setError(err.message)
        } else {
            setError("Something went wrong. Please retry.")
        }

    } finally {
        setLoading(false)
    }
}

function handleMessageChange(value: string) {
    setMessage(value)
    setError(null)
}

function handleRequirementUpdate(updated: Requirement) {

    setAnalysis(previous => {

        if (!previous) {
            return null
        }

        return {
            ...previous,

            requirements: previous.requirements.map(req =>

                req.id === updated.id
                    ? updated
                    : req

            )
        }
    })
}

function handleQuestionUpdate(
    updated: ClarificationQuestion
) {
    setAnalysis(previous => {

        if (!previous) {
            return null
        }

        return {
            ...previous,

            questions: previous.questions.map(question =>
                question.id === updated.id
                    ? updated
                    : question
            )
        }
    })
}

    return (
        <div className="flex min-h-screen flex-col bg-slate-50">

            <Header />

            <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-16">

                <div className="mb-10">

                    <p className="mb-3 text-xs font-bold tracking-widest text-teal-700">
                        PROJECT BRIEF BUILDER
                    </p>

                    <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                        Turn vague requests into
                        <span className="text-teal-700">
                            {" "}clear project briefs.
                        </span>
                    </h1>

                    <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
                        Identify confirmed requirements, uncover missing
                        decisions and prepare the right questions before
                        committing to a project.
                    </p>

                </div>
                <ServerStatus />
                <RequestInput
    message={message}
    onMessageChange={handleMessageChange}
    onAnalyze={handleAnalyze}
    loading={loading}
/>

{error && (

    <div
        role="alert"
        className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5"
    >

        <p className="font-semibold text-red-800">
            Unable to analyse request
        </p>

        <p className="mt-1 text-sm text-red-700">
            {error}
        </p>

        <button
            type="button"
            onClick={handleAnalyze}
            className="mt-3 text-sm font-semibold text-red-800 underline"
        >
            Try again
        </button>

    </div>

)}
{loading && (

    <div
        role="status"
        className="mt-8 rounded-2xl border border-teal-100 bg-white p-10 text-center"
    >

        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-teal-100 border-t-teal-700" />

        <h3 className="mt-5 text-lg font-semibold text-slate-800">
            Analysing your project request
        </h3>

        <p className="mt-2 text-sm text-slate-500">
            Extracting requirements, checking quotations
            and preparing clarification questions.
        </p>

    </div>

)}

{isStale && (
    <p
        role="status"
        className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
    >
        The message has changed since this brief was created.
        The brief and its quotations still refer to the earlier message.
    </p>
)}


{analysis && (

<AnalysisResults
    key={analysis.analysis_id}
    analysis={analysis}
    onRequirementUpdate={handleRequirementUpdate}
    onQuestionUpdate={handleQuestionUpdate}
/>
)}

                
            </main>
            <Footer />

        </div>
    )
}