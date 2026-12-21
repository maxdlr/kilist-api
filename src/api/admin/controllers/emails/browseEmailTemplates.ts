import { EMAIL_IDS, renderPreview } from "@/api/emails/previews";
import { DEFAULT_LANG } from "@/i18n";
import { Request, Response } from "express";

const browseEmailTemplates = async (_req: Request, res: Response) =>
  res.status(200).json(EMAIL_IDS.map((id) => ({ id, subject: renderPreview(id, DEFAULT_LANG).subject })));

export default browseEmailTemplates;
