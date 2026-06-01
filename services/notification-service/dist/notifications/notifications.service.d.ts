import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail/mail.service';
export declare class NotificationsService {
    private mail;
    private cfg;
    private readonly logger;
    private readonly fe;
    constructor(mail: MailService, cfg: ConfigService);
    handleEmailVerification(p: {
        email: string;
        username: string;
        verificationUrl: string;
    }): Promise<void>;
    handlePasswordReset(p: {
        email: string;
        username: string;
        resetUrl: string;
    }): Promise<void>;
    handleNewMessage(p: {
        recipientId: string;
        recipientEmail?: string;
        recipientName?: string;
        senderId: string;
        senderName?: string;
        roomId: string;
        preview: string;
    }): Promise<void>;
    handleUserCreated(p: {
        email: string;
        username: string;
    }): Promise<void>;
}
