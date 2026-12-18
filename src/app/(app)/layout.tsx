import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser, isSingleUserMode } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const singleUser = isSingleUserMode();

  if (!singleUser && !user) {
    redirect("/login");
  }

  return (
    <AppShell
      userName={user?.name}
      userEmail={user?.email}
      singleUserMode={singleUser}
    >
      {children}
    </AppShell>
  );
}
