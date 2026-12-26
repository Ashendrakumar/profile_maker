/**
 * Loads the public Profile Assistant widget on the portfolio site.
 * No token is sent, so the chatbot only reveals PUBLIC_FIELDS.
 * Set VITE_CHATBOT_URL to the chatbot service origin (no trailing /api).
 */

import { useEffect } from "react";

const configuredUrl = String(import.meta.env.VITE_CHATBOT_URL || "").trim();
const defaultUrl = import.meta.env.PROD
  ? "https://profile-assistant-chatbot.onrender.com"
  : "http://localhost:9000";
const CHATBOT_BASE_URL = (configuredUrl || defaultUrl).replace(/\/+$/, "");
const WIDGET_URL = `${CHATBOT_BASE_URL}/widget.js`;

let loadPromise: Promise<void> | null = null;

function loadWidgetScript(): Promise<void> {
  if (window.AppChat) return Promise.resolve();
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-chatbot-widget][src="${WIDGET_URL}"]`,
    );

    if (existing) {
      if (existing.dataset.loaded === "true") return resolve();
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error(`Could not load ${WIDGET_URL}`)),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = WIDGET_URL;
    script.async = true;
    script.dataset.chatbotWidget = "true";
    script.setAttribute("data-title", "Ask about these profiles");
    script.setAttribute("data-color", "#00897b");
    script.addEventListener("load", () => {
      script.dataset.loaded = "true";
      resolve();
    });
    script.addEventListener("error", () => {
      loadPromise = null;
      reject(new Error(`Could not load ${WIDGET_URL}`));
    });
    document.head.appendChild(script);
  });

  return loadPromise;
}

export function useChatbotWidget(token: string | null = null): void {
  useEffect(() => {
    let active = true;
    const activeToken = token || null;

    if (activeToken) window.CHATBOT_TOKEN = activeToken;
    else delete window.CHATBOT_TOKEN;

    loadWidgetScript().then(
      () => {
        if (active) window.AppChat?.setToken(activeToken);
      },
      (err: unknown) => {
        if (!active) return;
        console.warn(
          "[Chatbot]",
          err instanceof Error ? err.message : String(err),
        );
      },
    );

    return () => {
      active = false;
    };
  }, [token]);
}
