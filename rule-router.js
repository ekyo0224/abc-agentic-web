// The no-key router: a small, deterministic, rule-based stand-in for an LLM.
//
// The manifest names "browser://abc-rules/v1" as the site's default router. A browser cannot
// fetch that scheme, so install() answers those requests inside the page, in the OpenAI
// chat-completions streaming format that the runtime already speaks. Nothing leaves the page,
// there is no model, and the same question always gets the same answer.
//
// It does what an LLM would do in this network, by keyword rules: the router agent calls the
// specialist agent(s) that fit the question, the specialist reads the facts with its
// website_* tool and points the page at them, and the answer is the tool's own text.
// A visitor who adds their own key moves to the byok_router and never touches this file.

/**
 * Answers the runtime's chat-completions requests with keyword rules.
 */
export class RuleRouter {
  /**
   * The address the manifest uses for the default router.
   */
  static PREFIX = "browser://abc-rules/";

  /**
   * Words that send a question to each specialist agent.
   */
  static INTENTS = [
    { agent: "filming_guide", words: /\b(film|filming|filmed|record|recording|camera|tripod|video|angle|frame|framing|court|steady|footage|continuous|shoot|capture|clip|clips|rally|rallies|tip|tips|checklist|phone)\b/ },
    { agent: "published_research", words: /\b(research|published|data|stat|stats|statistics|number|numbers|how many|jobs?|reports?|levels?|declin\w*|reasons?|why|percent|percentage|%|1,117|aggregate|results?|tracked|tracking|rejected)\b/ },
    { agent: "app_status", words: /\b(app|apps|iphone|ios|apple|watch|garmin|android|wear|platform|platforms|free|paid|cost|price|pricing|available|availability|download|coming|soon)\b/ },
  ];

  /**
   * Questions this site must not answer. The answer is the site's own list of limits.
   */
  static BOUNDARY = /\b(threshold|thresholds|algorithm|engine|internal|internals|how (?:is|are|does|do) .*(?:level|chosen|decided|calculated|selected|computed)|accura\w+|location|gps|customer|customers|source code|minimum (?:length|duration|seconds)|seconds?)\b/;

  /**
   * Start answering requests for the default router. Safe to call more than once.
   */
  static install() {
    if (RuleRouter.installed || typeof window === "undefined") {
      return;
    }
    RuleRouter.installed = true;
    const realFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === "string" ? input : (input && input.url) || String(input);
      if (url.startsWith(RuleRouter.PREFIX)) {
        return RuleRouter.handle(url, init);
      }
      return realFetch(input, init);
    };
  }

  /**
   * Answer one request to the default router.
   *
   * :param url: The request address.
   * :param init: The fetch options, whose body is the chat-completions request.
   * :return: A promise of a Response.
   */
  static async handle(url, init) {
    if (url.endsWith("/models")) {
      const list = { object: "list", data: [{ id: "abc-rules-1" }, { id: "gpt-4o-mini" }] };
      return new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json" } });
    }
    const body = JSON.parse((init && init.body) || "{}");
    const turn = RuleRouter.decide(body.messages || [], body.tools || []);
    return new Response(RuleRouter.stream(turn), {
      status: 200,
      headers: { "Content-Type": "text/event-stream" },
    });
  }

  /**
   * Decide the next model turn: tool calls, or a final answer.
   *
   * :param messages: The conversation so far, in OpenAI format.
   * :param tools: The tool schemas offered to this agent.
   * :return: {text} for an answer, or {calls: [{name, args}]} for tool calls.
   */
  static decide(messages, tools) {
    const names = new Set(tools.map((t) => t.function && t.function.name));
    const role = RuleRouter.roleOf(messages);
    const lastUser = RuleRouter.lastIndex(messages, "user");
    const request = RuleRouter.textOf(messages[lastUser]);
    const results = messages.slice(lastUser + 1).filter((m) => m.role === "tool");
    const called = new Set(results.map((m) => m.name));

    if (role === "router") {
      if (results.length) {
        return { text: RuleRouter.combine(results) };
      }
      return RuleRouter.routeRequest(request.toLowerCase(), names);
    }
    // A specialist: read the facts, point the page at them, then answer with the facts.
    const spec = RuleRouter.SPECIALISTS[role];
    if (!spec) {
      return { text: "I have no rule for this agent." };
    }
    const read = `website_${spec.read}`;
    if (!called.has(read)) {
      if (!names.has(read)) {
        return { text: "The facts for this question are not available to me here." };
      }
      return { calls: [{ name: read, args: spec.args(request.toLowerCase()) }] };
    }
    if (names.has("website_show_section") && !called.has("website_show_section")) {
      return { calls: [{ name: "website_show_section", args: { section: spec.section } }] };
    }
    const answer = results.map((m) => RuleRouter.answerOf(m.content)).find(Boolean);
    return { text: answer || "I could not read the facts for this question." };
  }

  /**
   * The specialist agents' rules: the tool each one reads, the topic it asks for, and the
   * page section it shows.
   */
  static SPECIALISTS = {
    "filming guide": {
      read: "get_filming_guide",
      section: "filming",
      args: (q) => ({ topic: RuleRouter.topicOf(q, [
        ["camera", /camera|tripod|steady|shak|mov|pan|zoom/],
        ["framing", /frame|framing|player|court|visible|whole/],
        ["rallies", /rall(y|ies)/],
        ["checklist", /checklist|before|steps/],
      ], "overview") }),
    },
    "published research": {
      read: "get_published_research",
      section: "research",
      args: (q) => ({ topic: RuleRouter.topicOf(q, [
        ["decline_reasons", /declin|reason|why|tracked|rall|camera/],
        ["outcomes", /publish|level|outcome|report/],
      ], "overview") }),
    },
    "app status": {
      read: "get_app_status",
      section: "app",
      args: () => ({}),
    },
  };

  /**
   * Pick the specialists for a question. A question that touches a limit gets the limits.
   *
   * :param q: The lower-cased question.
   * :param names: The tool names this agent was offered.
   * :return: A decision, as for decide().
   */
  static routeRequest(q, names) {
    if (RuleRouter.BOUNDARY.test(q) && !/\bwatch recording\b/.test(q)) {
      return { text: RuleRouter.boundaryText(q) };
    }
    const calls = [];
    for (const intent of RuleRouter.INTENTS) {
      if (intent.words.test(q) && names.has(intent.agent)) {
        calls.push({ name: intent.agent, args: { request: q } });
      }
    }
    if (calls.length === 0) {
      return { text: RuleRouter.fallbackText() };
    }
    // A question about declines is mostly a question about the numbers; skip the generic
    // filming match on words such as "video" unless filming words are explicit.
    if (calls.length > 1 && /declin|why|reason|how many|percent|jobs/.test(q)
      && !/\b(film|filming|camera|tripod|tips?|how (?:do|should|to) )\b/.test(q)) {
      return { calls: calls.filter((c) => c.name !== "filming_guide") };
    }
    return { calls: calls };
  }

  /**
   * The answer for a question about what this site will not say.
   *
   * :param q: The lower-cased question.
   * :return: Markdown text.
   */
  static boundaryText(q) {
    const lead = /accura/.test(q)
      ? "The published facts do not say whether a watch changes accuracy, so I will not claim it."
      : "That is not something this site publishes, so I cannot answer it.";
    return `${lead}\n\nThis site does not cover:\n\n`
      + "- How the analysis engine works inside, including any limits or thresholds it uses.\n"
      + "- How a level is chosen.\n"
      + "- Customer data of any kind, and location features.\n"
      + "- Prices. Only the free or paid split is published.\n"
      + "- Badminton technique coaching.\n\n"
      + "I can help with: how to film one continuous match video, the published aggregate figures, "
      + "and which platforms the app is on.";
  }

  /**
   * The answer when no rule matches.
   *
   * :return: Markdown text.
   */
  static fallbackText() {
    return "I can help with three things:\n\n"
      + "- **Filming**: how to film one continuous match video.\n"
      + "- **Published figures**: how many jobs produced a report, published a level or declined, and why.\n"
      + "- **App status**: which platforms have the app, and what is free or paid.\n\n"
      + "_This is the no-key mode, which answers by simple rules. Add your own model key in the settings for free-form answers._";
  }

  /**
   * Put the specialists' answers together.
   *
   * :param results: The tool messages from the specialists.
   * :return: Markdown text.
   */
  static combine(results) {
    const texts = results.map((m) => RuleRouter.answerOf(m.content)).filter(Boolean);
    return texts.join("\n\n---\n\n") || "I could not read an answer for this question.";
  }

  /**
   * Find an agent's role marker ("Role: ...") in its system prompt.
   *
   * :param messages: The conversation.
   * :return: "router", or the specialist's role, or "".
   */
  static roleOf(messages) {
    const system = RuleRouter.textOf(messages.find((m) => m.role === "system"));
    const match = /^Role:\s*([a-z ]+)\./m.exec(system);
    return match ? match[1].trim() : "";
  }

  /**
   * Choose a topic by the first pattern that matches.
   *
   * :param q: The lower-cased question.
   * :param table: [topic, pattern] pairs.
   * :param fallback: The topic when nothing matches.
   * :return: The topic.
   */
  static topicOf(q, table, fallback) {
    for (const [topic, pattern] of table) {
      if (pattern.test(q)) {
        return topic;
      }
    }
    return fallback;
  }

  /**
   * Get the text answer out of a tool result, which may be JSON or plain text.
   *
   * :param content: The tool message content.
   * :return: The answer text, or "".
   */
  static answerOf(content) {
    const raw = typeof content === "string" ? content : JSON.stringify(content || "");
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return raw.trim();
    }
    const found = RuleRouter.findKey(parsed, "answer_markdown") || RuleRouter.findKey(parsed, "text");
    return found || (typeof parsed === "string" ? parsed : "");
  }

  /**
   * Search nested data for a string under a key.
   *
   * :param value: The data.
   * :param key: The key to look for.
   * :return: The string, or "".
   */
  static findKey(value, key) {
    if (!value || typeof value !== "object") {
      return "";
    }
    if (typeof value[key] === "string") {
      return value[key];
    }
    for (const inner of Object.values(value)) {
      const found = RuleRouter.findKey(inner, key);
      if (found) {
        return found;
      }
    }
    return "";
  }

  /**
   * The text of one message.
   *
   * :param message: An OpenAI message, or undefined.
   * :return: Its text.
   */
  static textOf(message) {
    if (!message) {
      return "";
    }
    return typeof message.content === "string" ? message.content : JSON.stringify(message.content || "");
  }

  /**
   * The index of the last message with a role, or -1.
   *
   * :param messages: The conversation.
   * :param role: The role to look for.
   * :return: The index.
   */
  static lastIndex(messages, role) {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === role) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Write a decision as the server-sent events the runtime reads.
   *
   * :param turn: The decision from decide().
   * :return: The event text.
   */
  static stream(turn) {
    const model = "abc-rules-1";
    const chunk = (delta, finish) => `data: ${JSON.stringify({
      model: model,
      choices: [{ index: 0, delta: delta, finish_reason: finish }],
    })}\n\n`;
    let out = "";
    if (turn.calls) {
      const stamp = Date.now().toString(36);
      turn.calls.forEach((call, index) => {
        out += chunk({
          tool_calls: [{
            index: index,
            id: `call_${stamp}_${index}`,
            type: "function",
            function: { name: call.name, arguments: JSON.stringify(call.args) },
          }],
        }, null);
      });
      out += chunk({}, "tool_calls");
    } else {
      for (let i = 0; i < turn.text.length; i += 48) {
        out += chunk({ content: turn.text.slice(i, i + 48) }, null);
      }
      out += chunk({}, "stop");
    }
    return `${out}data: [DONE]\n\n`;
  }
}
