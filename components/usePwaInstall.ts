"use client";

import { useCallback, useEffect, useState } from "react";
import {
  canUseNativeInstall,
  detectDevice,
  initInstallCapture,
  isInstalledThisSession,
  isStandaloneDisplay,
  promptNativeInstall,
  subscribeInstall,
  type BeforeInstallPromptEvent,
  type Device,
} from "@/lib/install";

export interface PwaInstallState {
  device: Device | null;
  /** True when the browser has given us a native one-tap install prompt. */
  canPrompt: boolean;
  /** True when running as the installed app (or just installed this session). */
  standalone: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
}

export function usePwaInstall(): PwaInstallState {
  const [device, setDevice] = useState<Device | null>(null);
  const [canPrompt, setCanPrompt] = useState(false);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    initInstallCapture();
    setDevice(detectDevice());
    const sync = () => {
      setCanPrompt(canUseNativeInstall());
      setStandalone(isStandaloneDisplay() || isInstalledThisSession());
    };
    sync();
    const unsubscribe = subscribeInstall(sync);
    const onReady = () => sync();
    window.addEventListener("desk:install-ready", onReady);
    const media = window.matchMedia("(display-mode: standalone)");
    media.addEventListener?.("change", sync);
    return () => {
      unsubscribe();
      window.removeEventListener("desk:install-ready", onReady);
      media.removeEventListener?.("change", sync);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    const outcome = await promptNativeInstall();
    setCanPrompt(canUseNativeInstall());
    if (outcome === "accepted") setStandalone(true);
    return outcome;
  }, []);

  return { device, canPrompt, standalone, promptInstall };
}

export type { BeforeInstallPromptEvent, Device };
