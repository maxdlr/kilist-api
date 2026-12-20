import doTransaction from "@/utils/doTransaction";
import { Request, Response } from "express";
import joinPopupByCode from "../services/joinPopupByCode";

const joinPopupCode = async ({ params, body, user }: Request, res: Response) =>
  res.status(200).json(await doTransaction((m) => joinPopupByCode(params.code, body ?? {}, m, user!, "code")));

export default joinPopupCode;
