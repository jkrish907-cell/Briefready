interface StatCardProps {
    label: string
    count: number
    color: string
}

export default function StatCard({
    label,
    count,
    color
}: StatCardProps) {

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5">

            <p className="text-sm text-slate-500">
                {label}
            </p>

            <p className={`mt-2 text-3xl font-bold ${color}`}>
                {count}
            </p>

        </div>
    )
}