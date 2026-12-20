import { escapeHtml } from "@/api/emails/helpers";
import { Lang } from "@/i18n";
import { datesLabel, formatCode, formatMoney } from "./helpers";
import { SpecialListWebData } from "./services/readSpecialListWeb";

const COPY = {
  en: {
    pick: "Which one are you?",
    someone: "Someone new",
    hidden: "Someone",
    yourName: "Your name",
    pickButton: (name: string) => `I'm ${name}`,
    continue: "Continue",
    youAre: (name: string) => `You're ${name}`,
    pile: (count: number) => `Up for grabs · ${count}`,
    getApp: "Get the app to take items",
    by: (name: string) => `${name}'s special list`,
    est: "est.",
    feed: {
      created: "created the special list",
      joined: "joined",
      took: "took",
      bought: "bought",
      "item.pile": "put up for grabs",
      "item.bring": "will bring",
      "item.bought": "bought",
      "item.home": "brings from home",
      gaveBack: "gave back",
      fromHome: "brings from home",
    } as Record<string, string>,
  },
  fr: {
    pick: "Tu es qui ?",
    someone: "Quelqu'un d'autre",
    hidden: "Quelqu'un",
    yourName: "Ton prénom",
    pickButton: (name: string) => `Je suis ${name}`,
    continue: "Continuer",
    youAre: (name: string) => `Tu es ${name}`,
    pile: (count: number) => `À prendre · ${count}`,
    getApp: "Installe l'appli pour prendre des articles",
    by: (name: string) => `La liste spéciale de ${name}`,
    est: "est.",
    feed: {
      created: "a créé la liste spéciale",
      joined: "a rejoint",
      took: "a pris",
      bought: "a acheté",
      "item.pile": "a mis à prendre",
      "item.bring": "apportera",
      "item.bought": "a acheté",
      "item.home": "apporte de chez soi",
      gaveBack: "a rendu",
      fromHome: "apporte de chez soi",
    } as Record<string, string>,
  },
};

const STYLE = `*{box-sizing:border-box}body{margin:0;background:#F6F4EF;color:#23221F;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:480px;margin:0 auto;padding:28px 20px 40px}.s{color:#8B887F;font-size:13px}h1{font-weight:500;font-size:28px;letter-spacing:-.02em;margin:6px 0 4px}
h2{font-weight:600;font-size:15px;margin:28px 0 8px}.row{display:flex;align-items:center;gap:12px;min-height:52px;border-bottom:1px solid #EFECE5;font-size:16px}
.row span:last-child{margin-left:auto;color:#8B887F;font-size:14px}label.row{cursor:pointer}input[type=text]{width:100%;height:50px;border:1px solid #D6D1C6;border-radius:12px;padding:0 14px;font:inherit;background:#fff}
.btn{display:flex;margin:28px auto 0;height:50px;border-radius:25px;border:1px solid #23221F;background:#23221F;color:#F6F4EF;font:600 15px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:0 22px;align-items:center;justify-content:center;text-decoration:none;width:max-content}
.ev{font-size:15px;padding:8px 0;border-bottom:1px solid #EFECE5}.ev b{font-weight:600}`;

const scriptValue = (value: string) => JSON.stringify(value).replace(/</g, "\\u003c");

// Keeps the submit label in step with the picked name; without script the form still posts.
const pickScript = (template: string, fallback: string) =>
  `<script>(function(){var f=document.forms[0],b=f.querySelector("button"),t=f.elements.namedItem("name");function u(){var r=f.querySelector("input[name=memberId]:checked");var n=r&&r.value?r.getAttribute("data-name"):t.value.trim();b.textContent=n?${scriptValue(template)}.replace("{}",n):${scriptValue(fallback)}}f.addEventListener("change",u);t.addEventListener("input",function(){var s=f.querySelector("input[name=memberId][value='']");if(s)s.checked=true;u()})})()</script>`;

const page = (title: string, body: string, lang: Lang) =>
  `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><style>${STYLE}</style></head><body><main>${body}</main></body></html>`;

export const renderSpecialListWeb = (data: SpecialListWebData, lang: Lang, appUrl: string | null, token: string | null = null) => {
  const copy = COPY[lang];
  const { specialList, members, me } = data;
  const admin = members.find((member) => member.role === "admin" && member.status === "joined");
  const header = `<div class="s">${escapeHtml(formatCode(specialList.code))} · ${escapeHtml(admin ? copy.by(admin.name) : "")} · ${escapeHtml(datesLabel(specialList.startsOn, specialList.endsOn, lang))}</div><h1>${escapeHtml(specialList.title)}</h1>`;

  if (!me) {
    const names = data.freeNames
      .map((entry, index) => `<label class="row"><input type="radio" name="memberId" value="${entry.id}" data-name="${escapeHtml(entry.name)}"${index === 0 ? " checked" : ""}> ${escapeHtml(entry.name)}</label>`)
      .join("");
    const button = data.freeNames[0] ? copy.pickButton(data.freeNames[0].name) : copy.continue;
    return page(
      specialList.title,
      `${header}<h2>${copy.pick}</h2><form method="post">${names}${token ? `<input type="hidden" name="token" value="${escapeHtml(token)}">` : `<label class="row"><input type="radio" name="memberId" value=""${data.freeNames.length ? "" : " checked"}> ${copy.someone}</label><p><input type="text" name="name" maxlength="40" placeholder="${copy.yourName}"></p>`}<button class="btn" type="submit">${escapeHtml(button)}</button></form>${token ? "" : pickScript(copy.pickButton("{}"), copy.continue)}`,
      lang,
    );
  }

  const name = (id: number | null) => (id === null ? copy.hidden : (members.find((member) => member.id === id)?.name ?? ""));
  const pile = data.items.filter((item) => item.status === "pile");
  const showPrices = specialList.settings.showPrices;
  const feed = data.events
    .filter((event) => copy.feed[event.kind])
    .map((event) => {
      const item = typeof event.data?.name === "string" ? ` <b>${escapeHtml(event.data.name)}</b>` : "";
      return `<div class="ev"><b>${escapeHtml(name(event.actorId))}</b> ${copy.feed[event.kind]}${item}</div>`;
    })
    .join("");
  const rows = pile
    .map((item) => `<div class="row"><span>${escapeHtml(item.name)}</span><span>${showPrices && item.estimate ? `~ ${formatMoney(item.estimate, specialList.currency, lang)} ${copy.est}` : ""}</span></div>`)
    .join("");
  const cta = appUrl ? `<a class="btn" href="${escapeHtml(appUrl)}">${copy.getApp}</a>` : "";
  return page(specialList.title, `${header}<div class="s">${escapeHtml(copy.youAre(me.name))}</div>${feed}<h2>${copy.pile(pile.length)}</h2>${rows}${cta}`, lang);
};
