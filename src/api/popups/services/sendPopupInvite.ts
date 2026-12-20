import { emailSettings } from "@/api/emails/helpers";
import sendEmail from "@/api/emails/services/sendEmail";
import PopupEntity from "@/entities/PopupEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { isLang, Lang } from "@/i18n";
import { afterCommit } from "@/utils/afterCommit";
import { EntityManager } from "typeorm";
import { datesLabel, isActive, memberToken } from "../helpers";
import notifyPopupMembers from "./notifyPopupMembers";

export const webUrl = (code: string, invitee?: Pick<PopupMemberEntity, "id">) => {
  const base = `${process.env.POPUP_WEB_URL ?? `${emailSettings().appUrl ?? ""}/p`}/${code}`;
  return invitee ? `${base}?m=${memberToken(invitee.id)}` : base;
};

const sendPopupInvite = (
  m: EntityManager,
  popup: PopupEntity,
  members: PopupMemberEntity[],
  actor: string,
  invitee: PopupMemberEntity,
  lang?: string | null,
) => {
  const people = members.filter(isActive).length;
  if (invitee.userId !== null) {
    notifyPopupMembers(m, popup, [invitee], "popupInvite", (user) => ({
      email: user.email,
      actor,
      popup: popup.title,
      popupId: popup.id,
      dates: datesLabel(popup.startsOn, popup.endsOn, user.language ?? "en"),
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
      "popupInstall",
      {
        email,
        actor,
        popup: popup.title,
        popupId: popup.id,
        dates: datesLabel(popup.startsOn, popup.endsOn, emailLang),
        people,
        webUrl: webUrl(popup.code, invitee),
      },
      emailLang,
    ).catch((error) => console.error("Failed to send pop-up invite", error?.message ?? error)),
  );
};

export default sendPopupInvite;
