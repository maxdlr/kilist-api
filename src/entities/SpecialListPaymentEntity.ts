import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { AbstractEntity } from "./AbstractEntity";
import SpecialListEntity from "./SpecialListEntity";

export type SpecialListPaymentKind = "pay" | "cancel" | "outside";
export type SpecialListPaymentStatus = "claimed" | "confirmed" | "refused";

@Entity({ name: "special_list_payments" })
export default class SpecialListPaymentEntity extends AbstractEntity {
  @Column()
  specialListId!: number;

  @ManyToOne(() => SpecialListEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "specialListId" })
  specialList!: SpecialListEntity;

  @Column()
  fromId!: number;

  @Column()
  toId!: number;

  @Column({ type: "int" })
  amount!: number;

  @Column({ type: "varchar", length: 8 })
  kind!: SpecialListPaymentKind;

  @Column({ type: "varchar", length: 16, nullable: true, default: null })
  method!: string | null;

  @Column({ type: "varchar", length: 200, nullable: true, default: null })
  reason!: string | null;

  @Column({ type: "varchar", length: 10, default: "claimed" })
  status!: SpecialListPaymentStatus;

  @Column({ type: "datetime", precision: 6 })
  at!: Date;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  answeredAt!: Date | null;
}
