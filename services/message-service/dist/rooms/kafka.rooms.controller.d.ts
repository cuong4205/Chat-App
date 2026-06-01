import { RoomsService } from './rooms.service';
export { RoomsKafkaController };
declare class RoomsKafkaController {
    private readonly svc;
    private readonly logger;
    constructor(svc: RoomsService);
    somthing(userId: string): Promise<any>;
}
