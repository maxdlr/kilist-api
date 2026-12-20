import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { AbstractEntity } from "./AbstractEntity";
import PopupEntity from "./PopupEntity";
import UserEntity from "./UserEntity";

export type PopupRole = "admin" | "member";
export type PopupMemberStatus = "invited" | "joined" | "declined" | "left" | "removed";

@Entity({ name: "popup_members" })
@Index(["popupId", "userId"])
export default class PopupMemberEntity extends AbstractEntity {
  @Column()
  popupId!: number;

  @ManyToOne(() => PopupEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "popupId" })
  popup!: PopupEntity;

  @Column({ type: "int", nullable: true, default: null })
  userId!: number | null;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "userId" })
  user!: UserEntity | null;

  @Column({ type: "varchar", length: 40 })
  name!: string;

  @Index()
  @Column({ type: "varchar", length: 255, nullable: true, default: null })
  email!: string | null;

  @Column({ type: "varchar", length: 8, default: "member" })
  role!: PopupRole;

  @Column({ type: "varchar", length: 10, default: "invited" })
  status!: PopupMemberStatus;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  joinedAt!: Date | null;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  invitedAt!: Date | null;

  @Column({ type: "int", default: 0 })
  seenEventId!: number;
}
