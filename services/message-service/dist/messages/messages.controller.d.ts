import { MessagesService } from './messages.service';
export declare class MessagesController {
    private readonly svc;
    constructor(svc: MessagesService);
    send(b: {
        roomId: string;
        content: string;
    }, req: any): Promise<import("./entities/message.entity").Message>;
    history(r: string, p: string, l: string, req: any): Promise<import("./messages.service").PaginatedMessages>;
    unread(r: string, req: any): Promise<number>;
    read(r: string, req: any): Promise<void>;
    del(id: string, req: any): Promise<{
        messageId: string;
        roomId: string;
    }>;
}
