import { Lang } from "@/i18n";
import { escapeHtml } from "../helpers";
import { EmailBlock } from "./blocks";
import { EmailTheme } from "./themes";

export type EmailParts = {
  theme: EmailTheme;
  subject: string;
  preheader: string;
  title: string;
  hero: EmailBlock;
  note?: string;
  paragraphs?: string[];
  button?: { label: string; url: string };
  closing?: string;
  footer: string;
  footerLink?: { label: string; url: string };
};

export type RenderedEmail = { subject: string; preheader: string; html: string; text: string };

const MOBILE_WIDTH = 520;
const DESKTOP_BREAKPOINT = 600;
const stylesOf = (t: EmailTheme) => `
  body { margin: 0; padding: 0; background: ${t.ground}; -webkit-text-size-adjust: 100%; }
  table { border-collapse: separate; }
  a { color: inherit; }
  @media only screen and (min-width: ${DESKTOP_BREAKPOINT}px) {
    .k-code { font-size: 64px !important; }
  }`;

const plainEdges = (t: EmailTheme) =>
  `border:${t.frameWidth}px solid ${t.frame};border-bottom-width:${t.frameBottomWidth}px;border-radius:${t.radius}px;`;

const paragraph = (value: string, size: number, t: EmailTheme) =>
  `<p style="margin:0 0 16px;font-family:${t.bodyFont};font-size:${size}px;line-height:1.5;color:${t.pageInk};">${escapeHtml(value)}</p>`;

const buttonOf = (button: NonNullable<EmailParts["button"]>, t: EmailTheme) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;"><tr><td align="center" style="background:${t.buttonFill};border:${t.buttonBorder}px solid ${t.buttonEdge};border-bottom-width:${t.buttonBottom}px;border-radius:${t.buttonRadius}px;"><a href="${escapeHtml(button.url)}" style="display:block;padding:${t.buttonPadding}px 24px;font-family:${t.bodyFont};font-size:${t.buttonSize}px;line-height:1.2;font-weight:${t.strongWeight};color:${t.buttonInk};text-decoration:none;">${escapeHtml(button.label)}</a></td></tr></table>`;

export const renderTicket = (parts: EmailParts, lang: Lang): RenderedEmail => {
  const { theme: t, title, hero, note, paragraphs = [], button, closing, footer, footerLink } = parts;

  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(parts.subject)}</title>
<link rel="stylesheet" href="${t.fontUrl}">
<style>${stylesOf(t)}</style>
</head>
<body>
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(parts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${t.ground};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" class="k-ticket" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${MOBILE_WIDTH}px;">
<tr>
<td class="k-main" align="center" style="background:${t.ticket};${plainEdges(t)}padding:32px 24px;">
${t.logo ? `<div style="font-family:${t.displayFont};font-size:${t.logoSize}px;line-height:1;font-weight:${t.strongWeight};color:${t.ink};padding-bottom:18px;">${escapeHtml(t.logo)}</div>` : ""}
<h1 style="margin:0 0 18px;font-family:${t.bodyFont};font-size:${t.titleSize}px;line-height:1.15;font-weight:${t.strongWeight};color:${t.ink};">${escapeHtml(title)}</h1>
${hero.html}
${note ? `<div style="padding-top:18px;font-family:${t.bodyFont};font-size:15px;line-height:1.4;font-weight:${t.noteWeight};color:${t.noteInk};">${escapeHtml(note)}</div>` : ""}
</td>
</tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${MOBILE_WIDTH}px;">
<tr><td align="center" style="padding-top:28px;">
${paragraphs.map((value, index) => paragraph(value, index === 0 ? 17 : 15, t)).join("\n")}
${button ? buttonOf(button, t) : ""}
${closing ? paragraph(closing, 15, t) : ""}
<p style="margin:0;font-family:${t.bodyFont};font-size:13px;line-height:1.5;color:${t.footerInk};">${escapeHtml(footer).replace(/[^\s@]+@[^\s@]+\.[a-z]{2,}/gi, (address) => `<a href="mailto:${address}" style="color:${t.footerInk};text-decoration:none;">${address}</a>`)}${footerLink ? ` <a href="${escapeHtml(footerLink.url)}" style="color:${t.footerInk};">${escapeHtml(footerLink.label)}</a>` : ""}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    title,
    hero.text,
    note,
    ...paragraphs,
    button && `${button.label}: ${button.url}`,
    closing,
    footer,
    footerLink && `${footerLink.label}: ${footerLink.url}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject: parts.subject, preheader: parts.preheader, html, text };
};
