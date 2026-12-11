// The actions this site shares with other agent sites, through its action bridge.
// When another site's assistant calls this site's network, the bridge loads this file in a
// hidden frame on this site's origin. It has no page and no visitor state.
//
// Only the three reads below are shared. They return the published aggregate facts that the
// public page already shows, so every site may call them ("*"). There are no shared writes.
import { Facts } from "../facts.js";

/**
 * Shares this site's public, read-only facts with partner sites.
 */
class BridgeActions {
  /**
   * Every site on the web. Safe here because each read returns only what the public page shows.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared reads. They keep the page's action names and inputs.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.read(
      "get_filming_guide",
      "Read the filming guide for one continuous badminton match video: camera, framing, rallies and a checklist. Changes nothing. Returns answer_markdown.",
      ["overview", "camera", "framing", "rallies", "checklist"],
      (args) => Facts.filming(args.topic),
    ));
    actions.register(BridgeActions.read(
      "get_published_research",
      "Read the published aggregate figures about production jobs and decline reasons. Changes nothing. Returns answer_markdown with the exact published numbers.",
      ["overview", "outcomes", "decline_reasons"],
      (args) => Facts.research(args.topic),
    ));
    actions.register(BridgeActions.read(
      "get_app_status",
      "Read which platforms have the app and the free versus paid split. Changes nothing. Returns answer_markdown.",
      null,
      () => Facts.app(),
    ));
  }

  /**
   * Build one shared read definition.
   *
   * :param name: The action name, the same as the page's own action.
   * :param description: What the read returns.
   * :param topics: The allowed topics, or null when the read takes no input.
   * :param run: The function that returns the facts.
   * :return: The action definition.
   */
  static read(name, description, topics, run) {
    const properties = topics ? { topic: { type: "string", enum: topics } } : {};
    return {
      name: name,
      description: description,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", additionalProperties: false, properties: properties },
      execute: run,
    };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
