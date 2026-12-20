import doTransaction from "@/utils/doTransaction";
import { Request, Response } from "express";
import previewPopupCode from "../services/previewPopupCode";

const readPopupCode = async ({ params, user }: Request, res: Response) =>
  res.status(200).json(await doTransaction((m) => previewPopupCode(user!, params.code, m)));

export default readPopupCode;
