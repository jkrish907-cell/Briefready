export default function Header() {

    return (
        <header className="border-b border-slate-200 bg-white">

            <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">

                <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-xl font-bold text-white">
                        B
                    </div>

                    <span className="text-xl font-bold tracking-tight text-slate-900">
                        BriefReady
                    </span>

                </div>

                <span className="text-xs font-semibold tracking-widest text-slate-500">
                    SCOPELENS
                </span>

            </div>

        </header>
    )
}