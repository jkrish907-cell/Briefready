import { useEffect, useState } from "react"
import { checkServer } from "../services/api"

type Status = "quiet" | "waking" | "unreachable"

export default function ServerStatus() {
    const [status, setStatus] = useState<Status>("quiet")

    useEffect(() => {
        let cancelled = false
        const slowTimer = setTimeout(() => setStatus("waking"), 3000)

        async function waitForServer() {
            const deadline = Date.now() + 120000

            while (!cancelled && Date.now() < deadline) {
                if (await checkServer()) {
                    clearTimeout(slowTimer)
                    if (!cancelled) setStatus("quiet")
                    return
                }
                if (!cancelled) setStatus("waking")
                await new Promise(resolve => setTimeout(resolve, 3000))
            }

            if (!cancelled) setStatus("unreachable")
        }

        waitForServer()

        return () => {
            cancelled = true
            clearTimeout(slowTimer)
        }
    }, [])

    if (status === "quiet") return null

    return (
        <p
            role="status"
            className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
            {status === "waking"
                ? "The server is waking up. This can take about a minute. You can type your request meanwhile."
                : "The server can't be reached right now. Please reload the page in a moment."}
        </p>
    )
}