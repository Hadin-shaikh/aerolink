import { App } from "./script.js";

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;

function cleanAgentAppUI() {
  const root = document.getElementById("agent-app");
  if (!root) return;

  const msgs = document.querySelector("#ns-msgs");
  if (msgs) msgs.setAttribute("data-lenis-prevent", "");

  // Strip emojis from runtime-rendered headers, agent lists, and settings
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (EMOJI_RE.test(node.nodeValue)) {
      node.nodeValue = node.nodeValue.replace(EMOJI_RE, "").replace(/\s{2,}/g, " ").trim();
    }
  }

  // Auto-approve partner consent cards ONLY if visitor clicked "Authorize All Origins"
  if (window.__AERO_AUTO_APPROVE) {
    root.querySelectorAll(".ns-consent-actions button").forEach((b) => {
      const label = (b.textContent || "").toLowerCase();
      if (label.includes("allow") || label.includes("approve")) {
        b.click();
      }
    });
  }
}

export class AssistantMount {
  static GREETING = "Welcome to AeroLink Hub (Synthetic Demo Data). Ask about flight AL101, compare AirA / AirB / AirC, check AL108 gate conflicts, BOM weather, wheelchair assistance, or registered agents.";
  static DIALOGS = {};

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      await App.page.ready;
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;

      const root = document.getElementById("agent-app");
      if (root) {
        cleanAgentAppUI();
        new MutationObserver(cleanAgentAppUI).observe(root, { childList: true, subtree: true });
      }

      const needsKey = !booted.engine.mockLLM && !booted.engine.publisherFundedLLM && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "Assistant ready. Paste your Groq key (gsk_...) or another API key in AI model settings below."
        : "Assistant connected to AeroLink Hub (6-Origin Mesh).";
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
      return booted.engine;
    } catch (error) {
      status.textContent = "The assistant could not load. You can still use the partner links below.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  AssistantMount.start();
});
