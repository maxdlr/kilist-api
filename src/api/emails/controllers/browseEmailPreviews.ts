import { LANGS } from "@/i18n";
import { Request, Response } from "express";
import { EMAIL_IDS } from "../previews";

const browseEmailPreviews = async (_req: Request, res: Response) => {
  const links = EMAIL_IDS.flatMap((id) =>
    LANGS.map((lang) => `<li><a href="/emails/preview/${id}?lang=${lang}">${id}: ${lang}</a></li>`),
  ).join("");

  return res.status(200).type("html").send(`<!doctype html><title>Kilist emails</title><ul>${links}</ul>`);
};

export default browseEmailPreviews;
