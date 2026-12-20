import doTransaction from "@/utils/doTransaction";
import { Request, Response } from "express";
import { normaliseCode } from "../helpers";
import joinPopupByCode from "../services/joinPopupByCode";
import { webCookie } from "./readPopupWebPage";

const COOKIE_DAYS = 120;

const pickPopupWebName = async ({ params, body }: Request, res: Response) => {
  const code = normaliseCode(params.code);
  const memberId = body?.memberId ? Number(body.memberId) : undefined;
  const { memberId: picked } = await doTransaction((m) =>
    joinPopupByCode(code, { memberId, name: body?.name, token: body?.token }, m, null, "web"),
  );
  res.cookie(webCookie(code), String(picked), { signed: true, httpOnly: true, sameSite: "lax", maxAge: COOKIE_DAYS * 86400000 });
  res.redirect(303, code);
};

export default pickPopupWebName;
