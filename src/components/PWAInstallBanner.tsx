"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  BookOpen,
  Download,
  Share,
  ChevronDown,
  ChevronUp,
  X,
  PlusSquare,
  CheckCircle2,
  MoreVertical,
  MoreHorizontal,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

type Platform = "ios" | "android" | "other";

type Props = {
  language?: "ko" | "en" | "fr";
  isNight?: boolean;
};

const STORAGE_KEY = "pwa-install-dismissed";
const DISMISS_DURATION = 7 * 24 * 60 * 60 * 1000;

const translations = {
  ko: {
    title: "사랑 말씀묵상",
    description: "홈 화면에서 매일 만나요.",
    install: "앱 설치",
    guide: "설치 안내",
    close: "닫기",
    iosSteps: [
      "브라우저의 공유 버튼을 눌러주세요.",
      "필요한 경우 ‘더 보기(View More)’를 눌러주세요.",
      "‘홈 화면에 추가’를 선택하세요.",
      "‘추가’를 눌러 설치를 완료하세요.",
    ],
    iosNote:
      "홈 화면 추가 메뉴가 없다면 Safari에서 시도해 주세요.",
    androidSteps: [
      "브라우저의 메뉴 버튼을 눌러주세요.",
      "‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택하세요.",
    ],
  },

  en: {
    title: "Sarang Daily Meditation",
    description: "Daily Scripture on your Home Screen.",
    install: "Install",
    guide: "Install guide",
    close: "Close",
    iosSteps: [
      "Tap the Share button in your browser.",
      "If needed, tap View More.",
      "Select Add to Home Screen.",
      "Tap Add to complete the installation.",
    ],
    iosNote:
      "If Add to Home Screen is unavailable, try Safari.",
    androidSteps: [
      "Tap the menu button in your browser.",
      "Select Install app or Add to Home screen.",
    ],
  },

  fr: {
    title: "Méditation Sarang",
    description: "La Parole de Dieu, chaque jour.",
    install: "Installer",
    guide: "Installation",
    close: "Fermer",
    iosSteps: [
      "Touchez le bouton Partager de votre navigateur.",
      "Si nécessaire, touchez Voir plus.",
      "Sélectionnez Sur l’écran d’accueil.",
      "Touchez Ajouter pour terminer l’installation.",
    ],
    iosNote:
      "Si cette option est indisponible, essayez Safari.",
    androidSteps: [
      "Touchez le menu de votre navigateur.",
      "Sélectionnez Installer l’application ou Ajouter à l’écran d’accueil.",
    ],
  },
};

// Read browser-owned state through a hydration-safe external store.
// "other" also means that the banner should remain hidden.
function getPlatformSnapshot(): Platform {
  if (typeof window === "undefined") return "other";

  const browser = window.navigator;
  const ua = browser.userAgent;

  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (browser.platform === "MacIntel" &&
      browser.maxTouchPoints > 1);

  const isAndroid = /Android/i.test(ua);

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (browser as Navigator & { standalone?: boolean }).standalone === true;

  if (isStandalone || (!isIOS && !isAndroid)) {
    return "other";
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);

    if (
      saved &&
      Date.now() - Number(saved) < DISMISS_DURATION
    ) {
      return "other";
    }
  } catch {
    // Continue if localStorage is unavailable.
  }

  return isIOS ? "ios" : "android";
}

function getServerPlatformSnapshot(): Platform {
  return "other";
}

function subscribeToPlatform(onStoreChange: () => void) {
  const mediaQueries = [
    window.matchMedia("(display-mode: standalone)"),
    window.matchMedia("(display-mode: fullscreen)"),
  ];

  for (const query of mediaQueries) {
    query.addEventListener("change", onStoreChange);
  }

  window.addEventListener("storage", onStoreChange);
  window.addEventListener("focus", onStoreChange);
  window.addEventListener("pageshow", onStoreChange);
  document.addEventListener("visibilitychange", onStoreChange);

  return () => {
    for (const query of mediaQueries) {
      query.removeEventListener("change", onStoreChange);
    }

    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("focus", onStoreChange);
    window.removeEventListener("pageshow", onStoreChange);
    document.removeEventListener("visibilitychange", onStoreChange);
  };
}

export default function PWAInstallBanner({
  language = "ko",
  isNight = false,
}: Props) {
  const platform = useSyncExternalStore(
    subscribeToPlatform,
    getPlatformSnapshot,
    getServerPlatformSnapshot
  );

  const [hidden, setHidden] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const t = translations[language] ?? translations.ko;

  // Subscribe to installation events; update React only in event handlers.
  useEffect(() => {
    // Capture native Android installation prompt.
    const handleBeforeInstallPrompt = (event: Event) => {
      if (!/Android/i.test(window.navigator.userAgent)) return;

      event.preventDefault();

      setInstallPrompt(
        event as BeforeInstallPromptEvent
      );
    };

    // Hide banner after successful installation.
    const handleAppInstalled = () => {
      setHidden(true);
      setInstallPrompt(null);
      setExpanded(false);
    };

    window.addEventListener(
      "beforeinstallprompt",
      handleBeforeInstallPrompt
    );

    window.addEventListener(
      "appinstalled",
      handleAppInstalled
    );

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );

      window.removeEventListener(
        "appinstalled",
        handleAppInstalled
      );
    };
  }, []);

  // Dismiss banner for seven days.
  const handleDismiss = () => {
    setHidden(true);
    setExpanded(false);

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        Date.now().toString()
      );
    } catch {
      // Dismiss for the current session.
    }
  };

  // Native installation or manual installation guide.
  const handleInstall = async () => {
    if (platform !== "android" || !installPrompt) {
      setExpanded((previous) => !previous);
      return;
    }

    try {
      await installPrompt.prompt();

      const choice = await installPrompt.userChoice;

      if (choice.outcome === "accepted") {
        setHidden(true);
        setExpanded(false);
      }
    } catch {
      setExpanded(true);
    } finally {
      setInstallPrompt(null);
    }
  };

  if (platform === "other" || hidden) return null;

  const canInstall =
    platform === "android" && installPrompt !== null;

  const steps =
    platform === "ios"
      ? t.iosSteps
      : t.androidSteps;

  const stepIcons =
    platform === "ios"
      ? [Share, MoreHorizontal, PlusSquare, CheckCircle2]
      : [MoreVertical, Download];

  // Outer background.
  const outerTheme = isNight
    ? "bg-[#1F252D]"
    : "bg-[#F3F4F6]";

  // Inverted card colors.
  const cardTheme = isNight
    ? "bg-[#D4AF37] text-[#1A1F26] border-[#C5A132]"
    : "bg-[#1E3A5F] text-white border-[#172E4C]";

  // Inverted icon and button colors.
  const invertedTheme = isNight
    ? "bg-[#1A1F26] text-[#D4AF37]"
    : "bg-white text-[#1E3A5F]";

  const descriptionTheme = isNight
    ? "text-[#45391C]"
    : "text-[#C6D7EC]";

  const guideTheme = isNight
    ? "bg-[#1A1F26] text-[#E6E9EE] border-[#B9972F]"
    : "bg-white text-[#334155] border-[#D6E3F0]";

  const stepIconTheme = isNight
    ? "bg-[#28303A] text-[#D4AF37]"
    : "bg-[#EFF6FF] text-[#1E3A5F]";

  const accentTheme = isNight
    ? "text-[#D4AF37]"
    : "text-[#1E3A5F]";

  return (
    <section
      aria-label={t.title}
      className={`
        w-full px-3 py-3
        transition-colors duration-200
        ${outerTheme}
      `}
    >
      {/* Independent installation card */}
      <div
        className={`
          mx-auto max-w-2xl
          rounded-2xl border
          px-3 py-2.5
          shadow-md
          transition-colors duration-200
          ${cardTheme}
        `}
      >
        {/* Compact installation bar */}
        <div className="flex items-center gap-2">

          {/* App icon */}
          <div
            className={`
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl
              ${invertedTheme}
            `}
          >
            <BookOpen
              className="h-5 w-5"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </div>

          {/* App information */}
          <div
            className="
              flex min-h-10 min-w-0 flex-1
              flex-col justify-center gap-0.5
            "
          >
            <p
              className="
                text-[14px] font-bold
                leading-[16px]
              "
            >
              {t.title}
            </p>

            <p
              className={`
                text-[11px] leading-[13px]
                ${descriptionTheme}
              `}
            >
              {t.description}
            </p>
          </div>

          {/* Installation button */}
          <button
            type="button"
            onClick={handleInstall}
            aria-expanded={
              canInstall ? undefined : expanded
            }
            aria-controls={
              canInstall
                ? undefined
                : "pwa-install-instructions"
            }
            className={`
              flex h-10 shrink-0
              items-center justify-center gap-1.5
              whitespace-nowrap rounded-xl
              px-3
              text-[14px] font-bold leading-none
              shadow-sm
              transition-opacity
              hover:opacity-90 active:opacity-75
              ${invertedTheme}
            `}
          >
            {canInstall ? (
              <Download
                className="h-4 w-4"
                aria-hidden="true"
              />
            ) : (
              <Share
                className="h-4 w-4"
                aria-hidden="true"
              />
            )}

            {canInstall ? t.install : t.guide}

            {!canInstall &&
              (expanded ? (
                <ChevronUp
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                />
              ) : (
                <ChevronDown
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                />
              ))}
          </button>

          {/* Close button */}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={t.close}
            className={`
              flex h-10 w-8 shrink-0
              items-center justify-center
              rounded-lg transition-colors
              ${
                isNight
                  ? "text-[#45391C] hover:bg-black/10"
                  : "text-[#C6D7EC] hover:bg-white/10"
              }
            `}
          >
            <X
              className="h-4 w-4"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Expandable installation guide */}
        <div
          id="pwa-install-instructions"
          hidden={!expanded || canInstall}
          className={`
            mt-3 rounded-xl border p-3
            ${guideTheme}
          `}
        >
          <ol className="space-y-3">
            {steps.map((step, index) => {
              const StepIcon = stepIcons[index];

              return (
                <li
                  key={index}
                  className="flex items-center gap-3"
                >
                  <div
                    className={`
                      flex h-9 w-9 shrink-0
                      items-center justify-center
                      rounded-lg
                      ${stepIconTheme}
                    `}
                  >
                    {StepIcon && (
                      <StepIcon
                        className="h-[18px] w-[18px]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <span className="text-[13px] leading-relaxed">
                    <span
                      className={`
                        mr-1 font-bold
                        ${accentTheme}
                      `}
                    >
                      {index + 1}.
                    </span>

                    {step}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* Optional iOS fallback */}
          {platform === "ios" && (
            <p
              className={`
                mt-3 border-t pt-3
                text-[11px] leading-relaxed
                ${
                  isNight
                    ? "border-[#323B46] text-[#9AA5B4]"
                    : "border-[#E2E8F0] text-[#64748B]"
                }
              `}
            >
              {t.iosNote}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
