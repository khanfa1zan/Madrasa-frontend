
export default function DashboardLoadingSkeleton() {
    return (
        <div className="min-h-screen bg-background p-5 md:p-8">
            <div className="fix space-y-8">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="skeleton-shimmer h-10 w-36 rounded-lg" />
                    <div className="skeleton-shimmer h-10 w-10 rounded-full" />
                </div>

                {/* Welcome section */}
                <section className="space-y-3">
                    <div className="skeleton-shimmer h-7 w-52 rounded-md" />
                    <div className="skeleton-shimmer h-4 w-64 max-w-full rounded-md" />
                </section>

                {/* Dashboard cards */}
                <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            key={index}
                            className="space-y-4 rounded-xl border border-border bg-surface p-5"
                        >
                            <div className="skeleton-shimmer h-11 w-11 rounded-lg" />
                            <div className="skeleton-shimmer h-5 w-32 rounded-md" />
                            <div className="skeleton-shimmer h-8 w-24 rounded-md" />
                        </div>
                    ))}
                </section>

                {/* Main content */}
                <section className="space-y-5 rounded-xl border border-border bg-surface p-5">
                    <div className="skeleton-shimmer h-6 w-40 rounded-md" />

                    {Array.from({ length: 4 }).map((_, index) => (
                        <div key={index} className="flex items-center gap-4">
                            <div className="skeleton-shimmer h-10 w-10 rounded-full" />

                            <div className="flex-1 space-y-2">
                                <div className="skeleton-shimmer h-4 w-1/2 rounded-md" />
                                <div className="skeleton-shimmer h-3 w-1/3 rounded-md" />
                            </div>
                        </div>
                    ))}
                </section>
            </div>
        </div>
    );
}
