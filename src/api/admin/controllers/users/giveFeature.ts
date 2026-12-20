import { Request, Response } from "express";
import { idOf } from "../../helpers";
import giveUserFeature from "../../services/users/giveUserFeature";

const giveFeature = async ({ params, body, user: admin }: Request, res: Response) =>
  res.status(201).json(await giveUserFeature(admin!, idOf(params.id), body?.featureId));

export default giveFeature;
