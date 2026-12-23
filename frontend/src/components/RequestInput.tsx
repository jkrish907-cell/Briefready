const EXAMPLE_MESSAGE =
    "Build a modern café website with a menu " +
    "and a booking form ASAP. " +
    "I’ll send the photos. Please suggest a timeline."


interface RequestInputProps {
    message: string
    onMessageChange: (value: string) => void
    onAnalyze: () => void
    loading: boolean
}


export default function RequestInput({
    message,
    onMessageChange,
    onAnalyze,
    loading
}: RequestInputProps) {

    function handleExample() {

        if (message.trim()) {

            const confirmed = window.confirm(
                "Replace your current message?"
            )

            if (!confirmed) {
                return
            }
        }

        onMessageChange(EXAMPLE_MESSAGE)
    }
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-4 flex items-center justify-between">

                <label
                    htmlFor="message"
                    className="font-semibold text-slate-800"
                >
                    Client request
                </label>
                <div className="flex items-center gap-4">
                <button
                    type="button"
                    onClick={() => onMessageChange("")}
                    disabled={!message.trim() || loading}
                    className="text-sm font-medium text-slate-500 hover:text-red-600 disabled:opacity-40"
                >
                    Clear
                </button>
                <button
                    type="button"
                    onClick={handleExample}
                    disabled={loading}
                    className="text-sm font-medium text-teal-700 hover:text-teal-900"
                >
                    Try an example
                </button>
                </div>


            </div>

            <textarea
                id="message"
                rows={8}
                maxLength={10000}
                value={message}
                disabled={loading}
                onChange={(event) => onMessageChange(event.target.value)}
                placeholder="Paste your client's message, email or project request here..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">

                <span
                    className={
                        message.length > 9000
                            ? "text-sm text-red-600"
                            : "text-sm text-slate-500"
                    }
                >
                    {message.length} / 10,000 characters
                </span>

                <button
    type="button"
    onClick={onAnalyze}
    disabled={!message.trim() || loading}
    className="rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
>

    {loading ? "Analysing..." : "Analyse Brief →"}

</button>
                

            </div>

        </section>
    )
}