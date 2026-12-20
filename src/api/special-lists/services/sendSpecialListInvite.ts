import sendEmail from "@/api/emails/services/sendEmail";
import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { isLang, Lang } from "@/i18n";
import { afterCommit } from "@/utils/afterCommit";
import { EntityManager } from "typeorm";
import { datesLabel, isActive, memberToken, specialListWebBase } from "../helpers";
import notifySpecialListMembers from "./notifySpecialListMembers";

export const webUrl = (code: string, invitee?: Pick<SpecialListMemberEntity, "id">) => {
  const base = `${specialListWebBase()}/${code}`;
  return invitee ? `${base}?m=${memberToken(invitee.id)}` : base;
};

const sendSpecialListInvite = (
  m: EntityManager,
  specialList: SpecialListEntity,
  members: SpecialListMemberEntity[],
  actor: string,
  invitee: SpecialListMemberEntity,
  lang?: string | null,
) => {
  const people = members.filter(isActive).length;
  if (invitee.userId !== null) {
    notifySpecialListMembers(m, specialList, [invitee], "specialListInvite", (user) => ({
      email: user.email,
      actor,
      specialList: specialList.title,
      specialListId: specialList.id,
      dates: datesLabel(specialList.startsOn, specialList.endsOn, user.language ?? "en"),
      people,
    }));
    return;
  }
  if (!invitee.email || process.env.NODE_ENV === "test") return;
  const email = invitee.email;
  const emailLang: Lang = isLang(lang) ? lang : "en";
  afterCommit(m, () =>
    void sendEmail(
      email,
      "specialListInstall",
      {
        email,
        actor,
        specialList: specialList.title,
        specialListId: specialList.id,
        dates: datesLabel(specialList.startsOn, specialList.endsOn, emailLang),
        people,
        webUrl: webUrl(specialList.code, invitee),
      },
      emailLang,
    ).catch((error) => console.error("Failed to send special list invite", error?.message ?? error)),
  );
};

export default sendSpecialListInvite;
