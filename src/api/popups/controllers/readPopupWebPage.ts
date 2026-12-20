import { emailSettings } from "@/api/emails/helpers";
import { DEFAULT_LANG, isLang, Lang } from "@/i18n";
import doTransaction from "@/utils/doTransaction";
import { Request, Response } from "express";
import { normaliseCode } from "../helpers";
import readPopupWeb from "../services/readPopupWeb";
import { renderPopupWeb } from "../web";

export const webCookie = (code: string) => `kp_${normaliseCode(code)}`;

export const webLang = (req: Request): Lang => {
  const lang = req.acceptsLanguages("fr", "en");
  return isLang(lang) ? lang : DEFAULT_LANG;
};

const readPopupWebPage = async (req: Request, res: Response) => {
  const code = req.params.code ?? "";
  const memberId = Number(req.signedCookies?.[webCookie(code)]) || null;
  const data = await doTransaction((m) => readPopupWeb(code, memberId, m));
  res.status(200).type("html").send(renderPopupWeb(data, webLang(req), emailSettings().appUrl));
};

export default readPopupWebPage;
