import { emailSettings } from "@/api/emails/helpers";
import notifyUser, { NotifyId, NotifyVars } from "@/api/notifications/services/notifyUser";
import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import UserEntity from "@/entities/UserEntity";
import UserRepository from "@/repositories/UserRepository";
import { afterCommit } from "@/utils/afterCommit";
import { EntityManager, In } from "typeorm";

export const specialListUrl = (specialListId: number) => `/special-lists/${specialListId}`;

export const appLink = () => emailSettings().appUrl;

type VarsFor<K extends NotifyId> = (user: UserEntity, member: SpecialListMemberEntity) => NotifyVars<K>;

const notifySpecialListMembers = <K extends NotifyId>(
  m: EntityManager,
  specialList: Pick<SpecialListEntity, "id">,
  members: SpecialListMemberEntity[],
  id: K,
  vars: VarsFor<K>,
) => {
  const targets = members.filter((member) => member.userId !== null);
  if (targets.length === 0 || process.env.NODE_ENV === "test") return;
  afterCommit(m, () =>
    setImmediate(async () => {
      try {
        const users = await UserRepository.find({
          where: { id: In(targets.map((member) => member.userId!)) },
          select: { id: true, email: true, username: true, language: true, deviceLanguage: true, notifications: true },
        });
        for (const member of targets) {
          const user = users.find((entry) => entry.id === member.userId);
          if (user) await notifyUser(user, id, vars(user, member));
        }
      } catch (error) {
        console.error(`Special list ${specialList.id} notification ${id} failed`, (error as Error)?.message ?? error);
      }
    }),
  );
};

export default notifySpecialListMembers;
