import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Room } from '../../rooms/entities/room.entity';
@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'text' }) content: string;
  @Index() @Column() senderId: string;
  @Index() @Column() roomId: string;
  @ManyToOne(() => Room, r => r.messages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'roomId' })
  room: Room;
  @Column({ default: false }) isDeleted: boolean;
  @Column({ nullable: true }) deletedAt: Date;
  @Column({ nullable: true }) deletedBy: string;
  @Column('uuid', { array: true, default: '{}' }) readBy: string[];
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
