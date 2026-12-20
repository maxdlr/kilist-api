import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { AbstractEntity } from "./AbstractEntity";
import SpecialListEntity from "./SpecialListEntity";

@Entity({ name: "special_list_events" })
@Index(["specialListId", "at"])
export default class SpecialListEventEntity extends AbstractEntity {
  @Column()
  specialListId!: number;

  @ManyToOne(() => SpecialListEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "specialListId" })
  specialList!: SpecialListEntity;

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
