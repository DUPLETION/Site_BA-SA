import { LayoutDashboard, BookOpen, BarChart3, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (pathname: string) => boolean;
};

export const navItems: NavItem[] = [
  {
    href: "/dashboard",
    label: "Обучение",
    icon: LayoutDashboard,
    match: (p) => p === "/dashboard" || p.startsWith("/lessons"),
  },
  {
    href: "/progress",
    label: "Прогресс",
    icon: BarChart3,
    match: (p) => p.startsWith("/progress"),
  },
  {
    href: "/",
    label: "Главная",
    icon: BookOpen,
    match: (p) => p === "/",
  },
];

export const appNavItems: NavItem[] = [
  {
    href: "/dashboard",
    label: "Обучение",
    icon: LayoutDashboard,
    match: (p) => p === "/dashboard" || p.startsWith("/lessons"),
  },
  {
    href: "/progress",
    label: "Прогресс",
    icon: BarChart3,
    match: (p) => p.startsWith("/progress"),
  },
];
