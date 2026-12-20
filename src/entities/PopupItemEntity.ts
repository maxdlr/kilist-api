import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { AbstractEntity } from "./AbstractEntity";
import PopupEntity from "./PopupEntity";

export type PopupItemStatus = "pile" | "claimed" | "bought" | "home" | "removed" | "dropped";

@Entity({ name: "popup_items" })
export default class PopupItemEntity extends AbstractEntity {
  @Column()
  popupId!: number;

  @ManyToOne(() => PopupEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "popupId" })
  popup!: PopupEntity;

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
  status!: PopupItemStatus;

  @Column({ type: "int", nullable: true, default: null })
  holderId!: number | null;

  @Column({ type: "int", nullable: true, default: null })
  addedById!: number | null;

  @Column({ type: "datetime", precision: 6, nullable: true, default: null })
  boughtAt!: Date | null;
}
