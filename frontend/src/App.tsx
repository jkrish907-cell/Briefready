import Header from "./components/Header"
import RequestInput from "./components/RequestInput"
import Footer from "./components/Footer"
import AnalysisResults from "./components/AnalysisResults"
import ServerStatus from "./components/ServerStatus"
import ProjectBar from "./components/ProjectBar"
import VersionPanel from "./components/VersionPanel"
import ClientUpdate from "./components/ClientUpdate"
import { useEffect, useReducer, useState } from "react"
import { analyzeMessage } from "./services/api"
import {
    createProject,
    projectReducer,
    type Project
} from "./state/projectReducer"
import {
    deleteProject,
    listProjects,
    loadActiveProject,
    saveProject
} from "./storage/projectStore"


export default function App() {

    const [project, dispatch] =
        useReducer(projectReducer, undefined, loadActiveProject)
    const { message, analysis } = project

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [saveFailed, setSaveFailed] = useState(false)

    const isStale =
        analysis !== null && message.trim() !== analysis.message.trim()

    useEffect(() => {
        setSaveFailed(!saveProject(project))
    }, [project])

    // The open project comes from state, the others from browser storage.
    const projects = [
        project,
        ...listProjects().filter(item => item.id !== project.id)
    ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

    function openProject(next: Project) {
        setError(null)
        dispatch({ type: "project_opened", project: next })
    }

    function handleDelete() {
        const label = project.name.trim() || "this project"

        if (!window.confirm(`Delete "${label}" and its saved versions? This cannot be undone.`)) {
            return
        }

        if (!deleteProject(project.id)) {
            setSaveFailed(true)
            return
        }

        openProject(listProjects()[0] ?? createProject())
    }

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
            dispatch({ type: "analysis_received", analysis: result })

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
        dispatch({ type: "message_changed", message: value })
        setError(null)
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

                {saveFailed && (
                    <p
                        role="alert"
                        className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    >
                        Your browser is not saving this project. Copy your
                        brief before closing the page.
                    </p>
                )}

                <ProjectBar
                    project={project}
                    projects={projects}
                    disabled={loading}
                    onRename={name =>
                        dispatch({ type: "project_renamed", name })}
                    onOpen={id => {
                        const next = projects.find(item => item.id === id)
                        if (next) openProject(next)
                    }}
                    onNew={() => openProject(createProject())}
                    onDelete={handleDelete}
                />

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


{(analysis || project.versions.length > 0) && (
    <VersionPanel
        key={`versions-${project.id}`}
        analysis={analysis}
        versions={project.versions}
        onSave={name => dispatch({ type: "version_saved", name })}
        onAgree={id => dispatch({ type: "version_agreed", id })}
        onRestore={id => dispatch({ type: "version_restored", id })}
    />
)}

{analysis && (
    <ClientUpdate
        key={`updates-${project.id}`}
        analysis={analysis}
        agreed={project.versions.find(version => version.agreed)}
        review={project.review ?? null}
        onReceived={review => dispatch({
            type: "review_received",
            projectId: project.id,
            analysisId: analysis.analysis_id,
            review
        })}
        onDecide={(id, accept) =>
            dispatch({ type: "proposal_decided", id, accept })}
        onClear={() => dispatch({ type: "review_cleared" })}
    />
)}

{analysis && (

<AnalysisResults
    key={analysis.analysis_id}
    analysis={analysis}
    completedIds={project.completedIds}
    onToggleDeliverable={id =>
        dispatch({ type: "deliverable_toggled", id })}
    onRequirementUpdate={requirement =>
        dispatch({ type: "requirement_updated", requirement })}
    onRequirementRemove={id =>
        dispatch({ type: "requirement_removed", id })}
    onQuestionUpdate={question =>
        dispatch({ type: "question_updated", question })}
/>
)}

                
            </main>
            <Footer />

        </div>
    )
}