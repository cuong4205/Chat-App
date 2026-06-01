import { NotificationsService } from './notifications.service';
export declare class NotificationsKafkaController {
    private svc;
    private readonly logger;
    constructor(svc: NotificationsService);
    onVerify(p: any): Promise<void>;
    onReset(p: any): Promise<void>;
    onMsg(p: any): Promise<void>;
    onCreated(p: any): Promise<void>;
}
