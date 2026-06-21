// users.kafka.controller.ts
import { Controller,Logger } from '@nestjs/common';
import { MessagePattern,Payload,EventPattern } from '@nestjs/microservices';
import { UsersService } from './users.service';
import { MSG_PATTERNS,KAFKA_TOPICS } from '../shared/events/kafka-topics';

export { UsersKafkaController };
@Controller()
class UsersKafkaController {
  private readonly logger = new Logger(UsersKafkaController.name);
  constructor(private readonly svc: UsersService) {}

  @MessagePattern(MSG_PATTERNS.USER_FIND_BY_ID)    
  async findById(@Payload() d:any) { 
    const u = await this.svc.findById(d.id); 
    return u ? this.svc.sanitize(u):null; 
  }
  
  @MessagePattern(MSG_PATTERNS.USER_FIND_BY_EMAIL) 
  async findByEmail(@Payload() d:any) { 
    return this.svc.findByEmail(d.email); 
  }

  @MessagePattern(MSG_PATTERNS.USER_CREATE)        
  async create(@Payload() d:any) { 
    return this.svc.sanitize(await this.svc.create(d)); 
  }

  @MessagePattern(MSG_PATTERNS.USER_UPDATE)        
  async update(@Payload() d:any) { 
    return this.svc.sanitize(await this.svc.update(d.id,d.dto)); 
  }

  @MessagePattern(MSG_PATTERNS.USER_UPDATE_STATUS) 
  async updateStatus(@Payload() d:any) { 
    await this.svc.updateStatus(d); 
    return {success:true}; 
  }

  @MessagePattern(MSG_PATTERNS.USER_SET_REFRESH)   
  async setRefresh(@Payload() d:any) { 
    await this.svc.setRefreshToken(d); 
    return {success:true}; 
  }

  @MessagePattern(MSG_PATTERNS.USER_VERIFY_EMAIL)  
  async verifyEmail(@Payload() d:any) { 
    return this.svc.sanitize(await this.svc.verifyEmail(d.token)); 
  }

  @MessagePattern(MSG_PATTERNS.USER_SEARCH)        
  async search(@Payload() d:any) { 
    return this.svc.search(d.query,d.excludeUserId); 
  }

  @MessagePattern(MSG_PATTERNS.USER_SET_RESET_TOKEN) 
  async setReset(@Payload() d:any) { 
    await this.svc.setPasswordResetToken({...d,expiry:new Date(d.expiry)}); 
    return {success:true}; 
  }
  
  @MessagePattern(MSG_PATTERNS.USER_RESET_PASSWORD)
  async resetPassword(@Payload() d: any) {
    return this.svc.sanitize(
      await this.svc.resetPassword(d.token, d.hashedPassword),
    );
  }

  @EventPattern(KAFKA_TOPICS.AUTH_PASSWORD_CHANGED) 
  async onPwChanged(@Payload() d:any) { 
    await this.svc.setRefreshToken({userId:d.userId,hashedToken:null}); 
  }

  @EventPattern(KAFKA_TOPICS.AUTH_SESSION_REVOKED)
  async onSessionRevoked(@Payload() d:any) {
    console.log("Log out")
  }
}
