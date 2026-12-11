// Renders the facts into the page. Independent of the assistant: if site.js fails, this still works.
import { Facts } from "./facts.js";

/**
 * Builds the page's fact cards from the Facts class.
 */
class Page {
  /**
   * Fill every card and the file list.
   */
  static render() {
    Page.filming();
    Page.research();
    Page.app();
    Page.boundaries();
    Page.files();
    document.addEventListener("click", Page.clearHighlight);
  }

  /**
   * Create an element with text.
   *
   * :param tag: The tag name.
   * :param text: The text content.
   * :return: The element.
   */
  static el(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) {
      node.textContent = text;
    }
    return node;
  }

  /**
   * Show the filming checklist, the same list the agent reads.
   */
  static filming() {
    const target = document.getElementById("filming-body");
    target.append(Page.el("p", "Film one continuous video of the match. Keep the player in frame the whole time, keep the camera steady, and keep the whole court in view."));
    const list = Page.el("ol");
    const items = [
      "Camera fixed in place, not hand-held.",
      "The whole court is in the picture.",
      "The player stays inside the picture.",
      "One continuous video, not several clips.",
      "Real rallies are played.",
    ];
    for (const item of items) {
      list.append(Page.el("li", item));
    }
    target.append(list);
    target.append(Page.note("General tips based on the published decline reasons. They cannot promise a level."));
  }

  /**
   * Create a small grey note paragraph.
   *
   * :param text: The text.
   * :return: The element.
   */
  static note(text) {
    const node = Page.el("p", text);
    node.className = "note";
    return node;
  }

  /**
   * Show the published figures as a table.
   */
  static research() {
    const r = Facts.RESEARCH;
    const target = document.getElementById("research-body");
    target.append(Page.el("p", `Production jobs ${r.period}: ${r.productionJobs} jobs, ${r.producedReport} produced a report.`));
    const top = [
      ["Published a level", r.publishedLevel.jobs, `${r.publishedLevel.share} of reported`],
      ["Declined", r.declined.jobs, `${r.declined.share} of reported`],
    ];
    target.append(Page.table(["Outcome", "Jobs", "Share"], top));
    target.append(Page.el("h3", "Decline reasons"));
    const rows = r.declineReasons.map((d) => [d.reason, d.jobs, `${d.share} of declines`]);
    target.append(Page.table(["Reason", "Jobs", "Share"], rows));
    target.append(Page.note("Only these decline reasons are itemised here."));
  }

  /**
   * Show which platforms have the app.
   */
  static app() {
    const a = Facts.APP;
    const target = document.getElementById("app-body");
    const rows = a.platforms.map((p) => [p.name, p.status, p.note || ""]);
    target.append(Page.table(["Platform", "Status", "Note"], rows));
    target.append(Page.el("p", a.pricing));
    target.append(Page.note(`As of ${a.asOf}.`));
  }

  /**
   * Show what the site does not answer.
   */
  static boundaries() {
    const target = document.getElementById("boundaries-body");
    const list = Page.el("ul");
    for (const item of Facts.BOUNDARIES) {
      list.append(Page.el("li", item));
    }
    target.append(list);
  }

  /**
   * List the public agent files with their full addresses.
   */
  static files() {
    const base = new URL("./", location.href);
    const entries = [
      ["Manifest", "agent-manifest.json"],
      ["Network definition", "abc_badminton_coach.network.json"],
      ["Network URL", "abc_badminton_coach"],
      ["Link map", "links.json"],
      ["Runtime", "runtime/index.js"],
    ];
    const list = document.getElementById("files");
    for (const [label, path] of entries) {
      const url = new URL(path, base).href;
      const term = Page.el("dt", label);
      const desc = Page.el("dd");
      if (label === "Network URL") {
        desc.append(Page.el("code", url));
      } else {
        const link = Page.el("a", url);
        link.href = url;
        desc.append(link);
      }
      list.append(term, desc);
    }
  }

  /**
   * Build a table.
   *
   * :param head: The column titles.
   * :param rows: The rows, each a list of strings.
   * :return: The table element.
   */
  static table(head, rows) {
    const table = Page.el("table");
    const header = Page.el("tr");
    for (const title of head) {
      header.append(Page.el("th", title));
    }
    table.append(header);
    for (const row of rows) {
      const tr = Page.el("tr");
      for (const cell of row) {
        tr.append(Page.el("td", cell));
      }
      table.append(tr);
    }
    return table;
  }

  /**
   * Remove a highlight the assistant added, when the visitor clicks a card.
   *
   * :param event: The click.
   */
  static clearHighlight(event) {
    if (event.target.closest("#sec-filming, #sec-research, #sec-app, #sec-boundaries")) {
      for (const card of document.querySelectorAll(".card.highlight")) {
        card.classList.remove("highlight");
      }
    }
  }
}

Page.render();
