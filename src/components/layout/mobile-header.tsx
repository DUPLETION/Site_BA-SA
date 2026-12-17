"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { appNavItems } from "@/lib/navigation";

export function MobileHeader() {
  const pathname = usePathname();
  const active = appNavItems.find((item) => item.match(pathname));
  const title = active?.label ?? "BA/SA LMS";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-white/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/85 md:hidden">
      <Link href="/dashboard" className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <GraduationCap className="h-4 w-4" />
        </div>
        <span className="text-sm font-semibold text-slate-900">BA/SA LMS</span>
      </Link>
      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
        {title}
      </span>
    </header>
  );
}
