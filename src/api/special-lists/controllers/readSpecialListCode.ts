import doTransaction from "@/utils/doTransaction";
import { Request, Response } from "express";
import previewSpecialListCode from "../services/previewSpecialListCode";

const readSpecialListCode = async ({ params, user }: Request, res: Response) =>
  res.status(200).json(await doTransaction((m) => previewSpecialListCode(user!, params.code, m)));

export default readSpecialListCode;
