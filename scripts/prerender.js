// Writes static HTML for public routes so crawlers that don't run JavaScript see the content,
// and generates sitemap.xml, llms.txt and llms-full.txt from the same data.
import fs from "node:fs";
import { posts, render } from "../dist-ssr/entry-server.js";
import { API_URL } from "../src/config.js";
import { SITE_URL } from "../src/data/siteInfo.js";
import { ELEMENT_ID } from "../src/services/prerenderData.js";
import { buildLlms } from "./llms.js";

// The API can be asleep, so allow for a slow first answer. If it stays down the build still
// succeeds: those pages keep their loading state for crawlers, exactly as before prerendering.
async function fetchApi(path) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(API_URL + path, { signal: AbortSignal.timeout(60_000) });
      if (response.ok) return await response.json();
      if (response.status < 500) return undefined; // e.g. 403: results not public
      throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      console.warn(`API ${path} failed (attempt ${attempt}): ${error.message}`);
    }
  }
  return undefined;
}

async function fetchAll(paths) {
  const entries = await Promise.all(paths.map(async (path) => [path, await fetchApi(path)]));
  return Object.fromEntries(entries.filter(([, data]) => data !== undefined));
}

const api = await fetchAll(["/jams", "/winners", "/partnered-jams", "/sponsors", "/sponsor-stats", "/figures"]);
const jams = api["/jams"] ?? [];
// The API only publishes results for jams whose voting has a closing time.
const results = await fetchAll(jams.filter((jam) => jam.votingClosesAt).map((jam) => `/jams/${jam.id}/results`));
const publicResults = Object.values(results).filter((r) => r.results?.length > 0).sort((a, b) => b.jam.id - a.jam.id);
Object.assign(api, results);

const postRoutes = posts.map((p) => `/blog/${p.slug}`);
const resultRoutes = publicResults.map(({ jam }) => `/jam/${jam.id}/results`);
const routes = ["/", "/jams", "/hof", "/team", "/voting", "/more-editions", "/sponsors", "/blog", ...postRoutes, ...resultRoutes];

const shell = fs.readFileSync("dist/index.html", "utf8");
// App routes that aren't prerendered fall back to this empty shell (vercel.json).
fs.writeFileSync("dist/spa.html", shell);

function prerender(route, file) {
  // React 19 emits <title>/<meta>/<link> first; they belong in <head>, replacing the template's generic ones.
  const { html: rendered, data } = render(route, api);
  const [, head, body] = rendered.match(/^((?:<(?:title|meta|link)\b[^>]*>(?:[^<]*<\/title>)?)*)([\s\S]*)$/);
  let html = shell;
  for (const tag of head.match(/<(?:title|meta|link)\b[^>]*>/g) ?? []) {
    const key = tag.match(/^<(title)|(?:name|property|rel)="([^"]+)"/);
    const pattern = key[1] ? /<title>[^<]*<\/title>\s*/ : new RegExp(`<(?:meta|link) (?:name|property|rel)="${key[2]}"[^>]*>\\s*`);
    html = html.replace(pattern, "");
  }
  if (!html.includes('<div id="root"></div>')) throw new Error(`index.html has no empty #root to fill (${route})`);
  const marked = head.replace(/<(title|meta|link)\b/g, "<$1 data-prerender");
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const dataScript = json === "{}" ? "" : `\n    <script type="application/json" id="${ELEMENT_ID}">${json}</script>`;
  // Replacer functions, because "$" sequences in page content are special in replacement strings.
  html = html
    .replace("</head>", () => `${marked}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>${dataScript}`);
  fs.mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
  fs.writeFileSync(file, html);
  console.log(`prerendered ${route} -> ${file}`);
}

for (const route of routes) prerender(route, route === "/" ? "dist/index.html" : `dist${route}/index.html`);
// Served with a real 404 status for unknown URLs (vercel.json).
prerender("/404", "dist/404.html");

const lastmod = Object.fromEntries(posts.map((p) => [`/blog/${p.slug}`, p.date]));
const urls = routes.map(
  (r) => `  <url><loc>${SITE_URL}${r}</loc>${lastmod[r] ? `<lastmod>${lastmod[r]}</lastmod>` : ""}</url>`,
);
fs.writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
);
console.log(`sitemap.xml: ${urls.length} urls`);

const llms = buildLlms({
  posts,
  jams,
  winners: api["/winners"] ?? [],
  results: publicResults,
  figures: api["/figures"],
  today: new Date().toISOString().slice(0, 10),
});
for (const [name, content] of Object.entries(llms)) {
  fs.writeFileSync(`dist/${name}`, content);
  console.log(`${name}: ${content.length} characters`);
}
