/**
 * Loads the public Profile Assistant widget on the portfolio site in manual
 * mode (Mode C): the portfolio page already fetched its JSON from the public
 * portfolio API, so we hand that JSON to the widget with AppChat.setData().
 * No token is used or needed.
 *
 * Set VITE_CHATBOT_URL to the chatbot service origin (no trailing /api).
 */

import { useEffect } from "react";
import {
  buildChatbotPayload,
  type PortfolioData,
} from "@src/lib/chatbotPayload";

const configuredUrl = String(import.meta.env.VITE_CHATBOT_URL || "").trim();
const defaultUrl = import.meta.env.PROD
  ? "https://profile-assistant-chatbot.onrender.com"
  : "http://localhost:9000";
const CHATBOT_BASE_URL = (configuredUrl || defaultUrl).replace(/\/+$/, "");
const WIDGET_URL = `${CHATBOT_BASE_URL}/widget.js`;

const SUGGESTIONS = [
  "Tell me about this person",
  "What skills does this person have?",
  "Tell me about their projects",
  "What is their work experience?",
  "How can I contact them?",
].join("|");

let loadPromise: Promise<void> | null = null;

function loadWidgetScript(): Promise<void> {
  if (window.AppChat) return Promise.resolve();
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-chatbot-widget][src="${WIDGET_URL}"]`,
    );

    if (existing) {
      if (existing.dataset.loaded === "true" || window.AppChat) {
        return resolve();
      }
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
    script.setAttribute("data-mode", "manual");
    script.setAttribute("data-title", "Portfolio Assistant");
    script.setAttribute("data-color", "#00897b");
    script.setAttribute("data-suggestions", SUGGESTIONS);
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

/**
 * Hand the loaded portfolio JSON to the chatbot. Call once the portfolio data
 * is available (the widget appears as soon as the session is created).
 */
export function useChatbotWidget(
  portfolio: PortfolioData | null | undefined,
): void {
  useEffect(() => {
    if (!portfolio) return;

    let active = true;
    loadWidgetScript().then(
      () => {
        if (!active) return;
        window.AppChat?.setData(buildChatbotPayload(portfolio));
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
  }, [portfolio]);
}
