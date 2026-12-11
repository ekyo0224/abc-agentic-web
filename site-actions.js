// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Three read actions return the published facts from facts.js. One write action,
// show_section, highlights a section of this page: the agent network acting on the site.
import { Facts } from "./facts.js";

/**
 * Describes the site's operations as actions the agents can call.
 *
 * The page renders from the same Facts class, so the assistant and the page agree.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.filmingAction());
    actions.register(SiteActions.researchAction());
    actions.register(SiteActions.appAction());
    actions.register(SiteActions.showSectionAction());
  }

  /**
   * Describe the filming guide read.
   *
   * :return: The action definition.
   */
  static filmingAction() {
    return {
      name: "get_filming_guide",
      description: "Read the filming guide for one continuous badminton match video: camera, framing, rallies and a checklist. Changes nothing. Call it for any question about how to film. Returns answer_markdown to pass on.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          topic: {
            type: "string",
            enum: ["overview", "camera", "framing", "rallies", "checklist"],
            description: "Which part of the guide. Leave out for the overview.",
          },
        },
      },
      execute: (args) => Facts.filming(args.topic),
    };
  }

  /**
   * Describe the published research read.
   *
   * :return: The action definition.
   */
  static researchAction() {
    return {
      name: "get_published_research",
      description: "Read the published aggregate figures about production jobs: how many produced a report, how many published a level or declined, and the decline reasons. Changes nothing. Call it for any question about those numbers. Returns answer_markdown with the exact published numbers.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          topic: {
            type: "string",
            enum: ["overview", "outcomes", "decline_reasons"],
            description: "Which part of the figures. Leave out for the overview.",
          },
        },
      },
      execute: (args) => Facts.research(args.topic),
    };
  }

  /**
   * Describe the app status read.
   *
   * :return: The action definition.
   */
  static appAction() {
    return {
      name: "get_app_status",
      description: "Read which platforms have the app (iPhone with Apple Watch recording, Garmin, and the Android and Wear OS status) and the free versus paid split. Changes nothing. Call it for any question about availability or cost. Returns answer_markdown.",
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      execute: () => Facts.app(),
    };
  }

  /**
   * Describe the page highlight. It only changes what the visitor sees, and one click on
   * the page removes it, so it is a "write" the visitor can undo.
   *
   * :return: The action definition.
   */
  static showSectionAction() {
    return {
      name: "show_section",
      description: "Scroll this page to a section and highlight it, so the visitor can see the facts you are quoting. Call it after you read the facts for that section. It changes only the view, nothing is saved.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["section"],
        properties: {
          section: {
            type: "string",
            enum: Facts.SECTIONS,
            description: "The section to show: filming, research, app or boundaries.",
          },
        },
      },
      execute: SiteActions.showSection,
    };
  }

  /**
   * Scroll to and highlight a section of the page.
   *
   * :param args: The validated arguments with section.
   * :return: ok true when the section was found, else ok false with a reason.
   */
  static showSection(args) {
    if (typeof document === "undefined") {
      return { ok: false, reason: "There is no page to show a section on." };
    }
    const target = document.getElementById(`sec-${args.section}`);
    if (!target) {
      return { ok: false, reason: `This page has no section called ${args.section}.` };
    }
    for (const old of document.querySelectorAll(".card.highlight")) {
      old.classList.remove("highlight");
    }
    target.classList.add("highlight");
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    return { ok: true, shown: args.section };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
