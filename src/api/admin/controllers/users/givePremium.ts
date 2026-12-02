import { Request, Response } from "express";
import { idOf } from "../../helpers";
import giveUserPremium from "../../services/users/giveUserPremium";

const givePremium = async ({ params, user: admin }: Request, res: Response) =>
  res.status(201).json(await giveUserPremium(admin!, idOf(params.id)));

export default givePremium;
