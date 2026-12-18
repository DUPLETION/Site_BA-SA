"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  lessonId: string;
  markComplete: boolean;
  href: string;
  className?: string;
  children: React.ReactNode;
};

/**
 * Navigates to the target page and, for an unfinished lecture, saves progress
 * first so reading a lesson through "Next lesson" still counts as completed.
 */
export function CompleteOnNavigateLink({
  lessonId,
  markComplete,
  href,
  className,
  children,
}: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!markComplete) return;
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, completed: true }),
      });
    } catch {
      // Navigation should not be blocked by a network hiccup.
    }
    router.push(href);
    router.refresh();
  }

  return (
    <a href={href} onClick={handleClick} className={className} aria-busy={pending}>
      {children}
    </a>
  );
}
