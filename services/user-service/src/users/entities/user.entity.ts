import { Entity,PrimaryGeneratedColumn,Column,CreateDateColumn,UpdateDateColumn,Index } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index({unique:true}) 
  @Column({length:200}) 
  email: string;

  @Index({unique:true}) 
  @Column({length:50})  
  username: string;

  @Column({length:100,nullable:true}) 
  displayName: string;

  @Column() 
  password: string;

  @Column({default:false}) 
  isEmailVerified: boolean;

  @Column({nullable:true}) 
  emailVerificationToken: string;

  @Column({nullable:true}) 
  passwordResetToken: string;

  @Column({nullable:true}) 
  passwordResetExpiry: Date;

  @Column({nullable:true}) 
  refreshTokenHash: string;

  @Column({default:'offline'}) 
  status: string;

  @Column({nullable:true}) 
  lastSeen: Date;

  @Column({nullable:true}) 
  avatarUrl: string;

  @CreateDateColumn() 
  createdAt: Date;

  @UpdateDateColumn() 
  updatedAt: Date;
}
