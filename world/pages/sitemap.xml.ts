import type { APIContext } from "astro";
import { pages, studies } from "../posts";

export const GET = async ({ site }: APIContext) => {
  const full = (p: string) => new URL(p, site).href, day = (d: Date) => d.toISOString().slice(0, 10);
  const url = (p: string, extra = "", when?: Date) => `  <url>\n    <loc>${full(p)}</loc>\n${when ? `    <lastmod>${day(when)}</lastmod>\n` : ""}${extra}  </url>\n`;
  /** A page in both languages, each entry naming the other. */
  const pair = (en: string, fr: string, when?: Date) => {
    const links = [["en", en], ["fr", fr], ["x-default", en]].map(([l, p]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${full(p)}" />\n`).join("");
    return url(en, links, when) + url(fr, links, when);
  };
  const cv = (l: string) => `/resume/chakib-belgaid-product-engineer-${l}.html`;
  const body = pair("/", "/fr/") + pair("/map/", "/fr/map/") + (await studies("en")).map((s) => pair(`/work/${s.slug}/`, `/fr/work/${s.slug}/`, s.data.updated)).join("") + url("/writing/") + (await pages()).map((p) => url(`/writing/${p.id}/`, "", p.data.date)).join("") + pair(cv("en"), cv("fr"));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}</urlset>\n`, { headers: { "Content-Type": "application/xml" } });
};
