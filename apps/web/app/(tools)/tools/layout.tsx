

import AdSlot from "@/components/common/AdSlot";

export default function ToolsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="mx-auto max-w-[1600px] px-4 py-6">

            {/* Mobile top advertisement */}
            <div className="mb-5 lg:hidden">
                <AdSlot position="top" />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[160px_minmax(0,1fr)_160px]">


                {/* Desktop left advertisement */}
                <aside className="hidden lg:block">
                    <div className="sticky top-20">
                        <AdSlot position="left" />
                    </div>
                </aside>

                {/* Tool page */}
                <main className="min-w-0">
                    {children}
                </main>

                {/* Desktop right advertisement */}
                <aside className="hidden lg:block">
                    <div className="sticky top-20">
                        <AdSlot position="right" />
                    </div>
                </aside>

            </div>
        </div>
    );
}