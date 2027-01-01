export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type Os = "mac" | "windows" | "linux" | "chromeos" | "android" | "ios" | "other";
export type Browser = "chrome" | "edge" | "safari" | "firefox" | "samsung" | "other";

export interface Device {
  os: Os;
  label: string;
  browser: Browser;
  browserLabel: string;
  mobile: boolean;
  chromium: boolean;
}

export function detectDevice(): Device {
  const ua = navigator.userAgent || "";
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform || navigator.platform || "";
  const iPadOs = platform === "MacIntel" && navigator.maxTouchPoints > 1;

  let browser: Browser = "other";
  let browserLabel = "your browser";
  if (/Edg\//.test(ua) || /EdgA\//.test(ua)) {
    browser = "edge";
    browserLabel = "Edge";
  } else if (/SamsungBrowser/.test(ua)) {
    browser = "samsung";
    browserLabel = "Samsung Internet";
  } else if (/OPR\//.test(ua)) {
    browser = "chrome";
    browserLabel = "Opera";
  } else if (/Firefox\//.test(ua) || /FxiOS\//.test(ua)) {
    browser = "firefox";
    browserLabel = "Firefox";
  } else if (/CriOS\//.test(ua) || /Chrome\//.test(ua) || /Chromium\//.test(ua)) {
    browser = "chrome";
    browserLabel = "Chrome";
  } else if (/Safari\//.test(ua)) {
    browser = "safari";
    browserLabel = "Safari";
  }

  let os: Os = "other";
  let label = "your device";
  let mobile = false;
  if (/CrOS/.test(ua)) {
    os = "chromeos";
    label = "Chromebook";
  } else if (/Android/i.test(ua)) {
    os = "android";
    label = /Mobile/i.test(ua) ? "Android phone" : "Android tablet";
    mobile = true;
  } else if (/iPad|iPhone|iPod/.test(ua) || iPadOs) {
    os = "ios";
    label = /iPad/.test(ua) || iPadOs ? "iPad" : "iPhone";
    mobile = true;
  } else if (/Mac/i.test(platform) || /Mac OS X/i.test(ua)) {
    os = "mac";
    label = "Mac";
  } else if (/Win/i.test(platform) || /Windows/i.test(ua)) {
    os = "windows";
    label = "Windows";
  } else if (/Linux/i.test(platform) || /Linux/i.test(ua) || /X11/i.test(ua)) {
    os = "linux";
    label = "Linux";
  }

  const chromium = browser === "chrome" || browser === "edge" || browser === "samsung" || /OPR\//.test(ua);
  return { os, label, browser, browserLabel, mobile, chromium };
}

export function actionLabel(device: Device | null): string {
  if (!device) return "Download for your device";
  if (device.os === "chromeos") return "Install on your Chromebook";
  return `Download for ${device.label}`;
}

export function detectionHint(d: Device): string {
  if (d.os === "ios") return "Tap Share → Add to Home Screen in Safari to install My Desk as an app.";
  if (d.os === "android") {
    return d.chromium
      ? "Chrome installs My Desk as an app from the menu — or tap Download for the steps."
      : "Open My Desk in Chrome on Android to install it as an app.";
  }
  if (d.os === "chromeos") {
    return d.chromium
      ? "Chrome installs My Desk from the address bar — it lands in your launcher and shelf like any app."
      : "Open My Desk in Chrome on your Chromebook to install it as an app.";
  }
  if (d.browser === "firefox") {
    return "Firefox can't install web apps — open My Desk in Chrome or Edge to install it, or keep using it in your browser.";
  }
  if (d.browser === "safari") {
    return d.os === "mac"
      ? "Use File → Add to Dock to install My Desk as a Mac app."
      : "My Desk installs best from Chrome or Edge on this device.";
  }
  if (d.chromium) return "My Desk installs as an app straight from the address bar — no app store.";
  return "My Desk installs as an app from Chrome or Edge — or keep using it right in your browser.";
}

export function installSteps(d: Device | null): string[] {
  if (!d) return ["Open this page in Chrome, Edge or Safari to install My Desk as an app."];
  if (d.os === "ios") {
    return [
      "Open this page in Safari (not inside another app).",
      "Tap the Share button — the square with an arrow pointing up.",
      "Scroll down, tap “Add to Home Screen”, then tap “Add”.",
    ];
  }
  if (d.os === "android") {
    if (d.browser === "firefox" || d.browser === "safari") {
      return [
        "Open this page in Chrome on Android.",
        "Tap the ⋮ menu (top-right) → “Install app” or “Add to Home screen”.",
        "Tap “Install” — My Desk appears on your home screen.",
      ];
    }
    return [
      "Tap the ⋮ menu in Chrome (top-right).",
      "Tap “Install app” (or “Add to Home screen”).",
      "Tap “Install” — My Desk opens full-screen.",
    ];
  }
  if (d.os === "chromeos") {
    return [
      "Open this page in Chrome on your Chromebook.",
      "Click the install icon in the address bar — or ⋮ → “Cast, save and share” → “Install page as app”.",
      "Click “Install” — it lands in your launcher and shelf.",
    ];
  }
  if (d.browser === "firefox") {
    return [
      "Firefox can't install web apps. Open this page in Chrome or Edge (or Safari on a Mac).",
      "In Chrome or Edge: click the install icon in the address bar.",
      "Or open the three-dot menu → “Cast, save and share” → “Install page as app”.",
    ];
  }
  if (d.os === "mac") {
    if (d.browser === "safari") {
      return [
        "In Safari: choose File → “Add to Dock”.",
        "Or open this page in Chrome/Edge and click the install icon in the address bar.",
        "My Desk opens like any other app — and stays signed in.",
      ];
    }
    return [
      "In Chrome or Edge: click the install icon in the address bar.",
      "Or open the three-dot menu → “Cast, save and share” → “Install page as app”.",
      "My Desk opens in its own window — and stays signed in.",
    ];
  }
  if (d.os === "windows") {
    return [
      "In Chrome or Edge: click the install icon in the address bar.",
      "Or open the three-dot menu → “Apps” → “Install this site as an app”.",
      "My Desk opens in its own window and pins to your taskbar.",
    ];
  }
  if (d.os === "linux") {
    return [
      "In Chrome or Chromium: click the install icon in the address bar.",
      "Or open the three-dot menu → “Cast, save and share” → “Install page as app”.",
      "My Desk opens in its own window like a native app.",
    ];
  }
  return [
    "Open this page in Chrome, Edge or Safari.",
    "Choose “Install app” from the browser menu, or “Add to Home Screen” on a phone.",
  ];
}

/* --------------------- shared one-tap install prompt store ------------------ */

type WindowWithPrompt = Window & { __mwInstallPrompt?: BeforeInstallPromptEvent | null };

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
let initialized = false;
const installListeners = new Set<() => void>();

function notifyInstall() {
  for (const listener of installListeners) listener();
}

export function initInstallCapture(): void {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;
  const w = window as WindowWithPrompt;
  if (w.__mwInstallPrompt) {
    deferredPrompt = w.__mwInstallPrompt;
    w.__mwInstallPrompt = null;
  }
  window.addEventListener("desk:install-ready", () => {
    if (w.__mwInstallPrompt) {
      deferredPrompt = w.__mwInstallPrompt;
      w.__mwInstallPrompt = null;
      notifyInstall();
    }
  });
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notifyInstall();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installed = true;
    notifyInstall();
  });
}

export function subscribeInstall(listener: () => void): () => void {
  initInstallCapture();
  installListeners.add(listener);
  return () => {
    installListeners.delete(listener);
  };
}

export function canUseNativeInstall(): boolean {
  initInstallCapture();
  return Boolean(deferredPrompt);
}

export function isStandaloneDisplay(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(display-mode: standalone)").matches) return true;
  if (window.matchMedia("(display-mode: window-controls-overlay)").matches) return true;
  return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function isInstalledThisSession(): boolean {
  return installed;
}

export async function promptNativeInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  initInstallCapture();
  const prompt = deferredPrompt;
  if (!prompt) return "unavailable";
  deferredPrompt = null;
  notifyInstall();
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice.catch(() => ({ outcome: "dismissed" as const }));
    if (choice.outcome === "accepted") {
      installed = true;
      notifyInstall();
    }
    return choice.outcome;
  } catch {
    return "unavailable";
  }
}
