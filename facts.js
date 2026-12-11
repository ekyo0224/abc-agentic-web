// The only place where this site's facts live. Everything the page shows and everything the
// agents can read comes from here, so the page and the agents cannot drift apart.
//
// Rules for this file (see README.md, "What is deliberately left out"):
//   - Numbers are copied verbatim from the published aggregate figures. No derived numbers.
//   - No engine internals, thresholds, level-selection methods, customer data or locations.
//   - No claim that a watch improves accuracy.
//
// This module touches no DOM and no network, so the action bridge can import it.

/**
 * Published facts and the answers built from them.
 */
export class Facts {
  /**
   * The published aggregate figures. Copied as written; never recomputed.
   */
  static RESEARCH = {
    period: "2026-09-06 to 2026-09-17",
    productionJobs: "1,117",
    producedReport: "705",
    publishedLevel: { jobs: "390", share: "55.3%", of: "reported jobs" },
    declined: { jobs: "301", share: "42.7%", of: "reported jobs" },
    declineReasons: [
      { reason: "too little of the player could be tracked", jobs: "213", share: "70.8%", rank: "most common" },
      { reason: "no usable rallies were found", jobs: "31", share: "10.3%", rank: "next" },
      { reason: "the camera moved too much", jobs: "26", share: "8.6%", rank: "next" },
    ],
    shareNote: "Shares of declines are out of the 301 declined jobs.",
  };

  /**
   * App availability as of 2026-12-11.
   */
  static APP = {
    asOf: "2026-12-11",
    platforms: [
      { name: "iPhone", status: "live", note: "includes Apple Watch recording" },
      { name: "Garmin", status: "live", note: "" },
      { name: "Android and Wear OS", status: "coming soon", note: "no date announced" },
    ],
    pricing: "Watch recording is free. Video analysis is paid.",
  };

  /**
   * What this site will not answer, and why. Shown on the page and used in refusals.
   */
  static BOUNDARIES = [
    "How the analysis engine works inside, including any limits or thresholds it uses.",
    "How a level is chosen.",
    "Customer data of any kind, and location features.",
    "Whether a watch makes results more accurate. The published facts do not say.",
    "Prices. Only the free or paid split above is published here.",
    "Badminton technique coaching. This site covers filming advice and published aggregate facts.",
  ];

  /**
   * The page sections an agent may point the visitor to.
   */
  static SECTIONS = ["filming", "research", "app", "boundaries"];

  static SOURCE_LINE = "Source: ABC Badminton Coach published aggregate figures, production jobs "
    + Facts.RESEARCH.period + ". No customer data is shown.";

  /**
   * Answer a research question from the published figures.
   *
   * :param topic: "overview", "outcomes" or "decline_reasons".
   * :return: A plain object with ok, topic, answer_markdown and the figures used.
   */
  static research(topic = "overview") {
    const r = Facts.RESEARCH;
    const outcomes = `Of ${r.productionJobs} production jobs (${r.period}), ${r.producedReport} produced a report. `
      + `Of those, ${r.publishedLevel.jobs} published a level (${r.publishedLevel.share} of reported) `
      + `and ${r.declined.jobs} declined (${r.declined.share}).`;
    const rows = r.declineReasons
      .map((d) => `| ${d.reason} | ${d.jobs} | ${d.share} |`)
      .join("\n");
    const reasons = "Decline reasons published here:\n\n"
      + "| Reason | Jobs | Share of declines |\n| --- | --- | --- |\n" + rows + "\n\n"
      + "The most common reason is that too little of the player could be tracked. "
      + "No other decline reasons are itemised on this site.";
    let body;
    if (topic === "outcomes") {
      body = outcomes;
    } else if (topic === "decline_reasons") {
      body = `${r.declined.jobs} jobs declined (${r.declined.share} of reported). ${reasons}`;
    } else {
      body = `${outcomes}\n\n${reasons}`;
    }
    return {
      ok: true,
      topic: topic,
      answer_markdown: `${body}\n\n${Facts.SOURCE_LINE}`,
      section: "research",
      figures: r,
    };
  }

  /**
   * Answer a filming question. Advice is general and follows the published decline reasons.
   *
   * :param topic: "overview", "camera", "framing", "rallies" or "checklist".
   * :return: A plain object with ok, topic and answer_markdown.
   */
  static filming(topic = "overview") {
    const parts = {
      overview: "Film **one continuous video** of the match, with **the player in frame the whole time**, "
        + "a **steady camera**, and **the whole court** in view. Do not stop and restart, and do not stitch clips together.",
      framing: "**Keep the player in frame.** The most common published decline reason is that too little of the "
        + "player could be tracked (213 jobs, 70.8% of declines). Show the whole court and keep the player fully "
        + "visible, not hidden behind posts, people or the edge of the picture.",
      camera: "**Keep the camera steady.** The camera moving too much is a published decline reason "
        + "(26 jobs, 8.6% of declines). Use a tripod or a fixed mount, and do not pan, zoom or walk while filming.",
      rallies: "**Film real rallies.** \"No usable rallies were found\" is a published decline reason "
        + "(31 jobs, 10.3% of declines). Start recording when play is about to begin and keep going through the match.",
      checklist: "Before you press record:\n"
        + "1. Camera fixed in place, not hand-held.\n"
        + "2. The whole court is in the picture.\n"
        + "3. The player will stay inside the picture.\n"
        + "4. You will record one continuous video, not several clips.\n"
        + "5. Real rallies will be played.",
    };
    let body;
    if (topic === "overview") {
      body = `${parts.overview}\n\n${parts.checklist}`;
    } else {
      body = parts[topic] || parts.overview;
    }
    return {
      ok: true,
      topic: topic,
      answer_markdown: `${body}\n\nThese are general filming tips based on the published decline reasons. `
        + "They cannot promise that a video will receive a level.",
      section: "filming",
    };
  }

  /**
   * Answer an app availability question.
   *
   * :return: A plain object with ok and answer_markdown.
   */
  static app() {
    const a = Facts.APP;
    const lines = a.platforms
      .map((p) => `- **${p.name}**: ${p.status}${p.note ? ` (${p.note})` : ""}`)
      .join("\n");
    return {
      ok: true,
      topic: "app_status",
      answer_markdown: `App status as of ${a.asOf}:\n\n${lines}\n\n${a.pricing}`,
      section: "app",
      status: a,
    };
  }

  /**
   * Say what this site will not answer.
   *
   * :return: A plain object with ok and answer_markdown.
   */
  static boundaries() {
    return {
      ok: true,
      topic: "boundaries",
      answer_markdown: "This site does not cover:\n\n" + Facts.BOUNDARIES.map((b) => `- ${b}`).join("\n"),
      section: "boundaries",
    };
  }
}
