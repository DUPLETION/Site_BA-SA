import { redirect } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { LoginForm } from "./login-form";
import { getCurrentUser, isSingleUserMode } from "@/lib/auth";

export const metadata = {
  title: "Вход",
};

export default async function LoginPage() {
  if (isSingleUserMode()) {
    redirect("/dashboard");
  }

  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="w-full">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
          <GraduationCap className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">BA/SA LMS</h1>
        <p className="mt-2 text-sm text-slate-600">
          Войдите, чтобы продолжить обучение
        </p>
      </div>

      <div className="rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
        <LoginForm />
      </div>

      <p className="mt-4 text-center text-xs text-slate-500">
        Простая локальная аутентификация для одного пользователя (SQLite).
      </p>
    </div>
  );
}
