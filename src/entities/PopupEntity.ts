import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { AbstractEntity } from "./AbstractEntity";
import UserEntity from "./UserEntity";

export const POPUP_STATUSES = ["open", "counting", "settling", "archived"] as const;
export type PopupStatus = (typeof POPUP_STATUSES)[number];

export type PopupDebt = { fromId: number; toId: number; amount: number };

export type PopupSettings = {
  canAdd: boolean;
  split: boolean;
  showPrices: boolean;
  hideBringers: boolean;
  remind: boolean;
};

@Entity({ name: "popups" })
export default class PopupEntity extends AbstractEntity {
  @Column({ type: "varchar", length: 60 })
  title!: string;

  @Column({ type: "varchar", length: 10 })
  startsOn!: string;

  @Column({ type: "varchar", length: 10 })
  endsOn!: string;

  @Column({ type: "boolean", default: true })
  shared!: boolean;

  @Column({ type: "varchar", length: 16, default: "blank" })
  template!: string;

  @Column({ type: "varchar", length: 16, default: "friends" })
  preset!: string;

  @Column({ type: "simple-json" })
  settings!: PopupSettings;

  @Column({ type: "varchar", length: 200, nullable: true, default: null })
  welcome!: string | null;

  @Column({ type: "varchar", length: 3, default: "EUR" })
  currency!: string;

  @Index({ unique: true })
  @Column({ type: "varchar", length: 8 })
  code!: string;

  @Column({ type: "varchar", length: 12, default: "open" })
  status!: PopupStatus;

  @Column({ type: "simple-json", nullable: true })
  debts!: PopupDebt[] | null;

  @Column({ type: "varchar", length: 10, nullable: true, default: null })
  remindedOn!: string | null;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  endedAt!: Date | null;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  archivedAt!: Date | null;

  @Column()
  creatorId!: number;

  @ManyToOne(() => UserEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "creatorId" })
  creator!: UserEntity;
}
