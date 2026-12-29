// Builds llms.txt (short index) and llms-full.txt (everything on one page) for AI assistants
// and agents. See https://llmstxt.org for the format.
import { API_URL } from "../src/config.js";
import { AI_POLICY, DISCORD_INVITE_URL, FAQS, HOST, SITE_DESCRIPTION, SITE_URL, describeFigures } from "../src/data/siteInfo.js";

const text = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
const link = (label, url) => `[${text(label).replace(/[[\]]/g, "\\$&")}](${url})`;
const ordinal = (place) => ({ 1: "1st", 2: "2nd", 3: "3rd" })[place] ?? `${place}th`;

export function buildLlms({ posts, jams, winners, results, figures, today }) {
  const url = (path) => `${SITE_URL}${path}`;
  const newestFirst = [...jams].sort((a, b) => b.id - a.id);
  const current = newestFirst.find((jam) => jam.status !== "completed");

  const about = [
    "# Micro Jam",
    `> ${SITE_DESCRIPTION}`,
    [
      "- What: an online game jam (game development competition). Entrants make a game in 48 hours.",
      "- When: every 2 weeks, since December 2023.",
      `- Where: games are submitted on itch.io. Official voting is on ${url("/")}, not on itch.io.`,
      "- Theme and prerequisite: following them is optional, but both are rating criteria.",
      `- AI policy: ${AI_POLICY.rule} ${AI_POLICY.note}`,
      `- Host: ${link(HOST.name, HOST.url)} (founder), from ${HOST.homeLocation.name}, with a volunteer team.`,
      `- Community: ${link("Discord server", DISCORD_INVITE_URL)}`,
      current && `- Current or next jam (as of ${today}): ${link(current.title, current.itchUrl)}`,
    ].filter(Boolean).join("\n"),
    ...(figures
      ? [
          `## Figures (as of ${figures.updatedAt.slice(0, 10)})`,
          describeFigures(figures),
          `${link("Live figures (JSON)", `${API_URL}/figures`)}: current totals and the numbers for each jam.`,
        ]
      : []),
  ];

  const pages = [
    "## Pages",
    [
      `- ${link("Home", url("/"))}: what Micro Jam is, total registrations and submissions, AI policy, FAQ`,
      `- ${link("Jams", url("/jams"))}: every Micro Jam so far, with links to itch.io`,
      `- ${link("Hall of Fame", url("/hof"))}: past winners by jam and category`,
      `- ${link("Voting", url("/voting"))}: vote for the next jam's prerequisite`,
      `- ${link("Extra editions", url("/more-editions"))}: co-hosted and partnered jams`,
      `- ${link("Team", url("/team"))}: who runs Micro Jam`,
      `- ${link("Sponsors", url("/sponsors"))}: sponsorship tiers and audience numbers`,
    ].join("\n"),
    "## Blog",
    posts.map((p) => `- ${link(p.title, url(`/blog/${p.slug}`))} (${p.date}): ${text(p.description)}`).join("\n"),
  ];

  const resultPages = results.length > 0 && [
    "## Full results",
    results
      .map(({ jam, results: games }) => {
        const top = games.slice(0, 3).map((g) => text(g.title)).join(", ");
        return `- ${link(`${jam.title} results`, url(`/jam/${jam.id}/results`))}: ${games.length} games ranked. Top rated: ${top}`;
      })
      .join("\n"),
  ];

  const more = [
    "## Optional",
    `- ${link("llms-full.txt", url("/llms-full.txt"))}: the FAQ, every jam with its registrations and submissions, and every recorded winner in one file`,
  ];

  const faq = [
    "## FAQ",
    // The AI answer is left to the policy above, which has the full rule.
    ...FAQS.filter((f) => !/\bAI\b/.test(f.q)).map((f) => `### ${f.q}\n\n${f.a}`),
  ];

  const jamFigures = figures && [
    "## Registrations and games per jam",
    [...figures.jams]
      .reverse()
      .map((jam) => `- ${link(jam.title, `https://itch.io/jam/${jam.slug}`)} (${jam.startsAt > figures.updatedAt ? "starts" : "started"} ${jam.startsAt.slice(0, 10)}): ${jam.joined} registrations, ${jam.entries} games`)
      .join("\n"),
  ];

  const allJams = jams.length > 0 && [
    "## All jams",
    newestFirst.map((jam) => `- ${link(jam.title, jam.itchUrl)} (${jam.status})`).join("\n"),
  ];

  const titleBySlug = Object.fromEntries(jams.map((jam) => [jam.itchUrl.split("/").pop(), jam.title]));
  const winnersByJam = [...new Set(winners.map((w) => w.jam))].sort().reverse();
  const allWinners = winners.length > 0 && [
    "## Winners",
    ...winnersByJam.map((slug) => {
      const lines = winners.filter((w) => w.jam === slug).map((w) => `- ${ordinal(w.place)}, ${text(w.category)}: ${link(w.gameName, w.gameUrl)}`);
      return `### ${titleBySlug[slug] ?? slug}\n\n${lines.join("\n")}`;
    }),
  ];

  const join = (...sections) => `${sections.filter(Boolean).flat().join("\n\n")}\n`;
  return {
    "llms.txt": join(about, pages, resultPages, more),
    "llms-full.txt": join(about, pages, faq, resultPages, jamFigures, allJams, allWinners),
  };
}
