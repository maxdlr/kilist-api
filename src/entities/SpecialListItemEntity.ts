import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { AbstractEntity } from "./AbstractEntity";
import SpecialListEntity from "./SpecialListEntity";

export type SpecialListItemStatus = "pile" | "claimed" | "bought" | "home" | "removed" | "dropped";

@Entity({ name: "special_list_items" })
export default class SpecialListItemEntity extends AbstractEntity {
  @Column()
  specialListId!: number;

  @ManyToOne(() => SpecialListEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "specialListId" })
  specialList!: SpecialListEntity;

  @Column({ type: "varchar", length: 60 })
  name!: string;

  @Column({ type: "varchar", length: 200, nullable: true, default: null })
  note!: string | null;

  @Column({ type: "varchar", length: 20, nullable: true, default: null })
  barcode!: string | null;

  @Column({ type: "int", nullable: true, default: null })
  estimate!: number | null;

  @Column({ type: "int", nullable: true, default: null })
  price!: number | null;

  @Column({ type: "boolean", default: true })
  shared!: boolean;

  @Column({ type: "varchar", length: 8, default: "pile" })
  status!: SpecialListItemStatus;

  @Column({ type: "int", nullable: true, default: null })
  holderId!: number | null;

  @Column({ type: "int", nullable: true, default: null })
  addedById!: number | null;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  boughtAt!: Date | null;
}
