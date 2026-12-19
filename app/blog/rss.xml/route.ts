import { getPosts } from "@/lib/content";
import { site } from "@/content/site";

export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** RSS 2.0 feed of the blog, newest first. Linked from every page via <link rel="alternate">. */
export function GET() {
  const posts = [...getPosts()].sort((a, b) => b.datePublished.localeCompare(a.datePublished));
  const items = posts.map((p) => `<item><title>${esc(p.title)}</title><link>${esc(p.canonical)}</link><guid isPermaLink="true">${esc(p.canonical)}</guid><pubDate>${new Date(p.datePublished).toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(site.name)} Blog</title><link>${site.url}/blog/</link><description>${esc(site.description)}</description><language>en</language>
${items}
</channel></rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
