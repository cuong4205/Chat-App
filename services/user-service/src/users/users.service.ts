import { Injectable,NotFoundException,ConflictException,Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository,ILike } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto,UpdateUserDto,SetRefreshTokenDto,UpdateStatusDto,SetPasswordResetTokenDto } from './dto/user.dto';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { KAFKA_TOPICS } from '../shared/events/kafka-topics';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly kafka: KafkaProducerService,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    if (await this.repo.findOne({where:{email:dto.email}})) throw new ConflictException('Email already registered');
    if (await this.repo.findOne({where:{username:dto.username}})) throw new ConflictException('Username taken');
    const user = this.repo.create({...dto, status:'offline'});
    return this.repo.save(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    await this.assertExists(id);
    await this.repo.update(id, {...dto});
    const updated = await this.findByIdOrFail(id);
    await this.kafka.emit(KAFKA_TOPICS.USER_UPDATED, {userId:id, changes:dto, updatedAt:new Date().toISOString()});
    return updated;
  }

  async setRefreshToken(dto: SetRefreshTokenDto) { 
    await this.repo.update(dto.userId,{refreshTokenHash:dto.hashedToken??null}); 
  }

  async updateStatus(dto: UpdateStatusDto)        {
     await this.repo.update(dto.userId,{status:dto.status, lastSeen:new Date()}); 
  }

  async verifyEmail(token: string): Promise<User> {
    const user = await this.repo.findOne({where:{emailVerificationToken:token}});
    if (!user) throw new NotFoundException('Invalid verification token');
    await this.repo.update(user.id,{isEmailVerified:true,emailVerificationToken:null});
    return this.findByIdOrFail(user.id);
  }

  async setPasswordResetToken(dto: SetPasswordResetTokenDto) {
    await this.repo.update(dto.userId,{passwordResetToken:dto.token, passwordResetExpiry:dto.expiry});
  }

  async resetPassword(token: string, hashedPassword: string): Promise<User> {
    const user = await this.repo.findOne({where:{passwordResetToken:token}});
    if (!user) throw new NotFoundException('Invalid reset token');

    if (user.passwordResetExpiry && user.passwordResetExpiry < new Date()) throw new ConflictException('Token expired');

    await this.repo.update(user.id,{
      password:hashedPassword, 
      passwordResetToken:null, 
      passwordResetExpiry:null, 
      refreshTokenHash:null
    });
    
    return await this.findByIdOrFail(user.id);
  }

  async findById(id: string)         {
     return await this.repo.findOne({where:{id}}); 
  }

  async findByIdOrFail(id: string)   { 
    const u = await this.repo.findOne({where:{id}}); 
    if (!u) throw new NotFoundException(); 
    return u; 
}
  async findByEmail(email: string)   {  
    const user = await this.repo.findOne({where:{email}});
    if (!user) return null;
    return {...user};
  }
  async findByUsername(u: string)    { return this.repo.findOne({where:{username:u}}); }

  async search(query: string, excludeUserId?: string): Promise<User[]> {
    const r = await this.repo.find({
      where: [
        { username: ILike(`%${query}%`) },
        { displayName: ILike(`%${query}%`) }
      ],
      take: 20,
      select: ['id', 'username', 'displayName', 'avatarUrl', 'status', 'isEmailVerified']
    });
    return excludeUserId ? r.filter(u => u.id !== excludeUserId) : r;
  }

  sanitize(user: User) {
    const { password, refreshTokenHash, emailVerificationToken, passwordResetToken, ...safe } = user as any;
    return safe;
  }

  private async assertExists(id: string) {
    if (!(await this.repo.findOne({where:{id},select:['id']}))) throw new NotFoundException();
  }
}
