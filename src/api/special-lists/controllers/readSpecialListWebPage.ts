import { emailSettings } from "@/api/emails/helpers";
import { DEFAULT_LANG, isLang, Lang } from "@/i18n";
import doTransaction from "@/utils/doTransaction";
import { Request, Response } from "express";
import { memberFromToken, normaliseCode } from "../helpers";
import readSpecialListWeb from "../services/readSpecialListWeb";
import { renderSpecialListWeb } from "../web";

export const webCookie = (code: string) => `kp_${normaliseCode(code)}`;

export const webLang = (req: Request): Lang => {
  const lang = req.acceptsLanguages("fr", "en");
  return isLang(lang) ? lang : DEFAULT_LANG;
};

const readSpecialListWebPage = async (req: Request, res: Response) => {
  const code = req.params.code ?? "";
  const memberId = Number(req.signedCookies?.[webCookie(code)]) || null;
  const token = typeof req.query.m === "string" ? req.query.m : null;
  const data = await doTransaction((m) => readSpecialListWeb(code, memberId, memberFromToken(token), m));
  res
    .status(200)
    .type("html")
    .send(renderSpecialListWeb(data, webLang(req), emailSettings().appUrl, data.invited ? token : null));
};

export default readSpecialListWebPage;
