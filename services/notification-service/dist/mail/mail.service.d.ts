import { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
export declare class MailService implements OnModuleInit {
    private cfg;
    private readonly logger;
    private transporter;
    private ready;
    constructor(cfg: ConfigService);
    onModuleInit(): void;
    send(opts: {
        to: string;
        subject: string;
        html: string;
    }): Promise<void>;
}
