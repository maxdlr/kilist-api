import UserEntity from "@/entities/UserEntity";
import { EntityManager, IsNull, Not } from "typeorm";

/** An invite only reaches an account whose owner proved the address: anyone can sign up with someone else's email. */
const findConfirmedUser = (m: EntityManager, email: string) =>
  m.findOne(UserEntity, { where: { email, emailConfirmedAt: Not(IsNull()) }, select: { id: true } });

export default findConfirmedUser;
