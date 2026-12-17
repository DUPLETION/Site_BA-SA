"use client";

import { useEffect, useState } from "react";
import { Download, PlusCircle, Share2, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "bas-lms-install-dismissed";

export function InstallPrompt() {
  const [ready, setReady] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
    const isIos = /iPad|iPhone|iPod/.test(nav.userAgent);

    setStandalone(isStandalone);
    setIos(isIos);
    setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
    setReady(true);

    if (isStandalone) return;

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setDismissed(true);
      window.localStorage.setItem(DISMISS_KEY, "1");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!deferred) return;
    setInstalling(true);
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") {
        setDismissed(true);
        window.localStorage.setItem(DISMISS_KEY, "1");
      }
    } catch {
      // Browser may cancel the prompt; keep the banner available.
    } finally {
      setDeferred(null);
      setInstalling(false);
    }
  }

  function dismiss() {
    setDismissed(true);
    window.localStorage.setItem(DISMISS_KEY, "1");
  }

  if (!ready || standalone || dismissed) return null;

  const canInstall = deferred !== null;
  // iOS Safari does not fire beforeinstallprompt; show manual steps instead.
  const showIosHint = !canInstall && ios;

  if (!canInstall && !showIosHint) return null;

  return (
    <aside
      className="fixed inset-x-3 bottom-20 z-40 rounded-xl border border-blue-200 bg-white p-3 shadow-lg md:inset-x-auto md:bottom-4 md:right-4 md:w-80"
      aria-label="Установка приложения"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Download className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">Установите BA/SA LMS</p>
          {canInstall ? (
            <>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Открывайте курс с домашнего экрана и занимайтесь даже без сети.
              </p>
              <button
                type="button"
                onClick={install}
                disabled={installing}
                className="mt-2 w-full rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {installing ? "Установка..." : "Установить приложение"}
              </button>
            </>
          ) : (
            <>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                В Safari нажмите <Share2 className="inline h-3.5 w-3.5" /> «Поделиться» →{" "}
                <PlusCircle className="inline h-3.5 w-3.5" /> «На главный экран».
              </p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Скрыть предложение установки"
          className="-mr-1 -mt-1 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
