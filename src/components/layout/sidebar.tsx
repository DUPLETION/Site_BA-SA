"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { appNavItems } from "@/lib/navigation";

type SidebarProps = {
  userName?: string | null;
  userEmail?: string | null;
  singleUserMode?: boolean;
};

export function Sidebar({ userName, userEmail, singleUserMode }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:bg-white">
      <div className="flex h-16 items-center gap-3 border-b px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-slate-900">BA/SA LMS</div>
          <div className="truncate text-xs text-slate-500">Учебная платформа</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {appNavItems.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-blue-50 text-primary"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-4">
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="truncate text-sm font-medium text-slate-900">
            {userName || "Студент"}
          </div>
          <div className="truncate text-xs text-slate-500">
            {userEmail || "локальный пользователь"}
          </div>
        </div>

        {!singleUserMode ? (
          <form action="/api/auth/logout" method="post" className="mt-3">
            <button
              type="submit"
              className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <LogOut className="h-4 w-4" />
              Выйти
            </button>
          </form>
        ) : (
          <p className="mt-3 px-1 text-[11px] leading-4 text-slate-400">
            Режим одного пользователя: вход отключен, прогресс сохраняется локально в SQLite.
          </p>
        )}
      </div>
    </aside>
  );
}
