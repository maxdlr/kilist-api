import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { AbstractEntity } from "./AbstractEntity";
import PopupEntity from "./PopupEntity";

export type PopupPaymentKind = "pay" | "cancel" | "outside";
export type PopupPaymentStatus = "claimed" | "confirmed" | "refused";

@Entity({ name: "popup_payments" })
export default class PopupPaymentEntity extends AbstractEntity {
  @Column()
  popupId!: number;

  @ManyToOne(() => PopupEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "popupId" })
  popup!: PopupEntity;

  @Column()
  fromId!: number;

  @Column()
  toId!: number;

  @Column({ type: "int" })
  amount!: number;

  @Column({ type: "varchar", length: 8 })
  kind!: PopupPaymentKind;

  @Column({ type: "varchar", length: 16, nullable: true, default: null })
  method!: string | null;

  @Column({ type: "varchar", length: 200, nullable: true, default: null })
  reason!: string | null;

  @Column({ type: "varchar", length: 10, default: "claimed" })
  status!: PopupPaymentStatus;

  @Column({ type: "datetime", precision: 6 })
  at!: Date;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  answeredAt!: Date | null;
}
