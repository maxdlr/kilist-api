import { Request, Response } from "express";
import { idOf } from "../../helpers";
import removeUserPremium from "../../services/users/removeUserPremium";

const removePremium = async ({ params, user: admin }: Request, res: Response) =>
  res.status(200).json(await removeUserPremium(admin!, idOf(params.id)));

export default removePremium;
