import { Marked } from "marked";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeLink(href: string, label: string): string {
  if (!/^(https?:|mailto:)/i.test(href.trim())) return label;
  const url = escapeHtml(href.replace(/&amp;/g, "&"));
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

// Replies are untrusted text: show raw HTML as text, allow only web and mail
// links, and never auto-load remote images.
const markdown = new Marked({
  breaks: true,
  gfm: true,
  renderer: {
    html: (html: string) => escapeHtml(html),
    link: (href: string, _title: string | null | undefined, text: string) => safeLink(href, text),
    image: (href: string, _title: string | null, text: string) =>
      safeLink(href, escapeHtml(text || "image"))
  }
});

export function renderMarkdown(text: string): string {
  return markdown.parse(text) as string;
}
