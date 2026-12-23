export default function Footer() {

    return (
        <footer className="border-t border-slate-200 bg-white">

            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-5 sm:flex-row">

                <div className="flex items-center gap-2">

                    <span className="font-semibold text-slate-800">
                        BriefReady
                    </span>

                    <span className="text-sm text-slate-500">
                        Built by SCOPELENS
                    </span>

                </div>

                <span className="text-xs font-medium tracking-wider text-slate-500">
                    CodeWarriors India 2026
                </span>

            </div>

        </footer>
    )
}