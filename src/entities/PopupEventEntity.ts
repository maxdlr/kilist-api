import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { AbstractEntity } from "./AbstractEntity";
import PopupEntity from "./PopupEntity";

@Entity({ name: "popup_events" })
@Index(["popupId", "at"])
export default class PopupEventEntity extends AbstractEntity {
  @Column()
  popupId!: number;

  @ManyToOne(() => PopupEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "popupId" })
  popup!: PopupEntity;

  @Column({ type: "varchar", length: 24 })
  kind!: string;

  @Column({ type: "int", nullable: true, default: null })
  actorId!: number | null;

  @Column({ type: "int", nullable: true, default: null })
  itemId!: number | null;

  @Column({ type: "int", nullable: true, default: null })
  targetId!: number | null;

  @Column({ type: "simple-json", nullable: true })
  data!: Record<string, unknown> | null;

  @Column({ type: "datetime", precision: 6 })
  at!: Date;
}
