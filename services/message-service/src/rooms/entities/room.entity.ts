import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Message } from '../../messages/entities/message.entity';
import { RoomMember } from './room-member.entity';
@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ nullable: true, length: 100 }) name: string;
  @Index() @Column({ default: 'direct' }) type: string;
  @Column({ nullable: true, length: 500 }) description: string;
  @Index() @Column() createdById: string;
  @Column({ nullable: true }) avatarUrl: string;
  @OneToMany(() => RoomMember, m => m.room, { cascade: true }) members: RoomMember[];
  @OneToMany(() => Message, m => m.room) messages: Message[];
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
