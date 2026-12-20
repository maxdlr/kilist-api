import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { AbstractEntity } from "./AbstractEntity";
import SpecialListEntity from "./SpecialListEntity";
import UserEntity from "./UserEntity";

export type SpecialListRole = "admin" | "member";
export type SpecialListMemberStatus = "invited" | "joined" | "declined" | "left" | "removed";

@Entity({ name: "special_list_members" })
@Index(["specialListId", "userId"])
export default class SpecialListMemberEntity extends AbstractEntity {
  @Column()
  specialListId!: number;

  @ManyToOne(() => SpecialListEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "specialListId" })
  specialList!: SpecialListEntity;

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
  role!: SpecialListRole;

  @Column({ type: "varchar", length: 10, default: "invited" })
  status!: SpecialListMemberStatus;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  joinedAt!: Date | null;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  invitedAt!: Date | null;

  @Column({ type: "int", default: 0 })
  seenEventId!: number;
}
