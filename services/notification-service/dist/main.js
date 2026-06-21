"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const microservices_1 = require("@nestjs/microservices");
const swagger_1 = require("@nestjs/swagger");
const app_module_1 = require("./app.module");
async function bootstrap() {
    const logger = new common_1.Logger('NotificationService');
    const app = await core_1.NestFactory.create(app_module_1.AppModule, { logger: ['error', 'warn', 'log'] });
    app.setGlobalPrefix('api');
    app.connectMicroservice({
        transport: microservices_1.Transport.KAFKA,
        options: {
            client: {
                clientId: 'notification-service',
                brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
                retry: { retries: 10 },
            },
            consumer: {
                groupId: 'notification-service-consumer',
                allowAutoTopicCreation: true,
                fromBeginning: false,
            },
        },
    });
    const cfg = new swagger_1.DocumentBuilder().setTitle('Notification Service').addBearerAuth().build();
    swagger_1.SwaggerModule.setup('api/notifications/docs', app, swagger_1.SwaggerModule.createDocument(app, cfg));
    await app.startAllMicroservices();
    await app.listen(process.env.PORT || 3005, '0.0.0.0');
    logger.log(`Notification Service :${process.env.PORT || 3005}`);
}
bootstrap();
//# sourceMappingURL=main.js.map