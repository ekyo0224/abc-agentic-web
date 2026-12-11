# ABC Badminton Coach - an open agentic website

An entry for the Open Agentic Web Challenge. It is a static site: HTML, CSS, JavaScript and JSON. No build step, no server code, no analytics.

A small agent network answers three kinds of badminton questions:

- **filming_guide**: how to film one continuous match video (steady camera, player in frame, whole court, real rallies).
- **published_research**: answers only from published aggregate figures (1,117 production jobs, 2026-09-06 to 2026-09-17; 705 produced a report; 390 published a level, 301 declined; the three decline reasons).
- **app_status**: which platforms have the app (iPhone with Apple Watch recording, Garmin; Android and Wear OS coming soon) and free versus paid.
- **coach_router** is the front agent. It hands each question to the specialist(s) that fit.

## Spec followed

Minimum Viable Specification for a Worldwide Agentic Web, MVP profile 0.3 (18 Nov 2026):
https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md

The site was built by following the repository's `agentify-website` skill and its runtime.

## Files (all in `site/`)

| File | Purpose |
| --- | --- |
| `agent-manifest.json` | The agent-site manifest: network name, front agent, location of the network, default router, peer policy, actions. |
| `abc_badminton_coach.hocon` | Source of the network (Neuro SAN HOCON subset). |
| `abc_badminton_coach.network.json` | **The public agent-network `.json`**, generated from the HOCON by the skill's `build_network.mjs`. Do not edit by hand. |
| `runtime/` | **The browser runtime** (copy of the challenge repository's runtime, unchanged, Apache-2.0). |
| `index.html`, `styles.css`, `app.js` | The page: fact cards rendered from `facts.js`. Works without the assistant. |
| `site.js` | Mounts the runtime's chat, settings and agents panels. **The interface for users.** |
| `rule-router.js` | The no-key router (see below). |
| `facts.js` | The only source of facts, for the page and the agents. |
| `site-actions.js` | The site's own actions the agents can call: three reads and `show_section`, which highlights a card on the page. **The agent network interacting with the website.** |
| `bridge/` | Action bridge so other agentic sites can call this network. `bridge-actions.js` shares the three reads. |
| `links.json`, `agent-mcp.json`, `.well-known/` | Link map and discovery files (generated). |
| `_headers` | CORS and CSP headers for Netlify-style hosts. |

## Settings for LLMs and keys

Open **AI model settings** under the chat. Enter a provider URL (any OpenAI-compatible endpoint that allows browser CORS), a model and your key. The key is stored in this browser's localStorage only and is sent only to the provider URL you typed. It is never put in a URL, the manifest, a prompt or a request to another site. Use **Delete setup** to remove it. On `localhost`, the runtime also mirrors the key into a cookie for local convenience, so use a low-limit key for local tests.

## No-key mode

With no key, the manifest's default router is `browser://abc-rules/v1`. `rule-router.js` answers these requests inside the page, in the OpenAI streaming format, using keyword rules: the router agent picks specialists, each specialist reads its facts with a `website_*` action, the page highlights the matching card, and the answer is the tool's own text. No model is called and nothing leaves the page. The chat badge says "rule-based router (no LLM)". It is deliberately simple; add a key for free-form answers.

## Spec conformance

- Network definition: Neuro SAN data model, resolved JSON, no includes or substitutions; front agent `coach_router`.
- Manifest lists `name`, `front_man`, `hocon`; peer policy is closed; no peers.
- Runtime runs in the browser; validation runs before any model call.
- Grounded capabilities are same-site registered actions with JSON-Schema inputs and effect classes (`read`, `write`).
- BYOK is optional and key-scoped to the chosen router. Peers inherit the caller's router.
- Callable by other sites: the manifest and network are public; serve with the CORS headers in `_headers`.
- MCP: not used. The project's own MCP endpoint rejects browser origins ("Invalid Origin header"), and this site does not proxy it, so it fails closed.

Conformance was checked with the repository's `build_network.mjs --check` and `check_partner.mjs`. The repository says an official validator will be added before the deadline; run it before submitting.

## Run locally

Needs Node.js 22 or newer and a clone of https://github.com/cognizant-ai-labs/agentic-web (for the skill's scripts):

```
node skills/agentify-website/scripts/serve_site.mjs path/to/site --port 8080
```

Open http://127.0.0.1:8080/. `python -m http.server` also shows the page, but sends no CORS headers, so other sites cannot call it.

## Privacy

No analytics, cookies or third-party scripts. In no-key mode nothing is sent anywhere. With your own key, your messages and the facts the agents read go to the provider you chose.

## What is deliberately left out

Engine internals, thresholds, how a level is chosen, customer data, location features, prices, and any claim that a watch improves accuracy. The agents are instructed to say the published facts do not cover these.

## License

MIT (see `LICENSE`). `runtime/` keeps its Apache-2.0 license (`runtime/LICENSE.txt`).
