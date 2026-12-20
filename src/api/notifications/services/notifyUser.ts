import { emailLang } from "@/api/emails/helpers";
import sendEmail from "@/api/emails/services/sendEmail";
import { EmailId, EmailVars } from "@/api/emails/templates";
import sendPush from "@/api/push/services/sendPush";
import UserEntity from "@/entities/UserEntity";
import { ALWAYS_EMAIL, choiceOf, findEvent, PushOnlyId } from "../catalog";

type Recipient = Pick<UserEntity, "id" | "email" | "language" | "deviceLanguage" | "notifications">;

export type NotifyId = EmailId | PushOnlyId;
export type NotifyVars<K extends NotifyId> = K extends EmailId ? EmailVars[K] : Record<string, unknown>;

const notifyUser = async <K extends NotifyId>(user: Recipient, id: K, vars: NotifyVars<K>) => {
  const event = findEvent(id);
  const choice = (ALWAYS_EMAIL as readonly string[]).includes(id) ? "email" : event ? choiceOf(user.notifications, event) : "none";

  if (choice === "push" || choice === "both") {
    await sendPush(user, id, vars as Record<string, unknown>).catch((error) =>
      console.error(`Failed to send ${id} push`, error?.message ?? error),
    );
  }
  if ((choice === "email" || choice === "both") && user.email && event?.channels.includes("email") !== false) {
    const emailId = id as EmailId;
    await sendEmail(user.email, emailId, vars as EmailVars[EmailId], emailLang(user), id === "accountDeleted" ? undefined : user.id).catch((error) =>
      console.error(`Failed to send ${id} email`, error?.message ?? error),
    );
  }
  return choice;
};

export default notifyUser;
