import doTransaction from "@/utils/doTransaction";
import { Request, Response } from "express";
import joinSpecialListByCode from "../services/joinSpecialListByCode";

const joinSpecialListCode = async ({ params, body, user }: Request, res: Response) =>
  res.status(200).json(await doTransaction((m) => joinSpecialListByCode(params.code, body ?? {}, m, user!, "code")));

export default joinSpecialListCode;
