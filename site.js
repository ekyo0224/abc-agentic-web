// Mounts the assistant inside the page. Loaded with <script type="module" src="site.js">.
//
// The page works without this file (app.js renders the facts). If the assistant fails to
// boot, the status line says so and the page stays usable.
import { RuleRouter } from "./rule-router.js";

/**
 * Boots the browser runtime in the page's assistant section.
 */
export class AssistantMount {
  /**
   * The first chat message once the assistant is ready.
   */
  static GREETING = "Hi. I can explain how to film one continuous match video, read you the published aggregate figures, and say which platforms the app is on. Try one of the questions above.";

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Answer requests for the site's no-key router before the runtime makes any.
      RuleRouter.install();
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      const needsKey = !booted.engine.mockLLM
        && !booted.engine.publisherFundedLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "Add your model key in AI model settings below to start."
        : "Ready. No key needed: answers come from simple rules over the published facts. Add your own key below for free-form answers.";
      AssistantMount.greet();
      AssistantMount.wireChips();
      AssistantMount.relabelBadge();
      return booted.engine;
    } catch (error) {
      status.textContent = "The assistant could not load. The page and the facts above still work.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Replace the runtime's general first chat message with GREETING.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  /**
   * The runtime labels every non-mock reply "real LLM". Replies from the rule router are not
   * from an LLM, so keep the label honest.
   */
  static relabelBadge() {
    const fix = () => {
      for (const badge of document.querySelectorAll(".ns-llmbadge")) {
        if (badge.textContent.includes("abc-rules-1")) {
          badge.textContent = "rule-based router (no LLM)";
          badge.title = "Answered by the rules in rule-router.js, inside this page. No model was called.";
        }
      }
    };
    new MutationObserver(fix).observe(document.querySelector("#agent-app"), { subtree: true, childList: true, characterData: true });
    fix();
  }

  /**
   * Make each question chip send its text through the chat's own form.
   */
  static wireChips() {
    for (const chip of document.querySelectorAll("[data-ask]")) {
      chip.disabled = false;
      chip.addEventListener("click", AssistantMount.ask.bind(null, chip.dataset.ask));
    }
  }

  /**
   * Put a question in the chat box and press the chat's own Send button.
   *
   * :param text: The question.
   */
  static ask(text) {
    const input = document.querySelector("#ns-input");
    if (!input) {
      return;
    }
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#ns-send")?.click();
    document.querySelector("#assistant").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

// Boot only in a browser.
if (typeof window !== "undefined") {
  await AssistantMount.start();
}
