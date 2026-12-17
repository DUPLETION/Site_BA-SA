import { Sidebar } from "@/components/layout/sidebar";
import { BottomNav } from "@/components/layout/bottom-nav";
import { MobileHeader } from "@/components/layout/mobile-header";

type AppShellProps = {
  children: React.ReactNode;
  userName?: string | null;
  userEmail?: string | null;
  singleUserMode?: boolean;
};

export function AppShell({ children, userName, userEmail, singleUserMode }: AppShellProps) {
  return (
    <div className="min-h-dvh bg-slate-50">
      <div className="mx-auto flex min-h-dvh w-full max-w-[1600px]">
        <Sidebar userName={userName} userEmail={userEmail} singleUserMode={singleUserMode} />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileHeader />
          <main className="flex-1 px-4 py-4 pb-24 sm:px-6 sm:py-6 md:pb-8 lg:px-8">
            <div className="mx-auto w-full max-w-5xl">{children}</div>
          </main>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
