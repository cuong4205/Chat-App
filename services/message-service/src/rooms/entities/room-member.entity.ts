import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { Room } from './room.entity';
@Entity('room_members')
@Unique(['roomId', 'userId'])
export class RoomMember {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column() roomId: string;
  @ManyToOne(() => Room, r => r.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'roomId' })
  room: Room;
  @Index() @Column() userId: string;
  @Column({ default: 'member' }) role: string;
  @Column({ nullable: true }) lastReadAt: Date;
  @CreateDateColumn() joinedAt: Date;
}
