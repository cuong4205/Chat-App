"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const platform_socket_io_1 = require("@nestjs/platform-socket.io");
const swagger_1 = require("@nestjs/swagger");
const microservices_1 = require("@nestjs/microservices");
const app_module_1 = require("./app.module");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.setGlobalPrefix('api');
    app.enableCors({ origin: process.env.FRONTEND_URL || '*', credentials: true });
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
    }));
    app.useWebSocketAdapter(new platform_socket_io_1.IoAdapter(app));
    app.connectMicroservice({
        transport: microservices_1.Transport.KAFKA,
        options: {
            client: {
                clientId: 'message-service',
                brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
                retry: { retries: 10 },
            },
            consumer: {
                groupId: 'message-service-consumer',
                allowAutoTopicCreation: true,
            },
        },
    });
    const cfg = new swagger_1.DocumentBuilder().setTitle('Message Service').addBearerAuth().build();
    swagger_1.SwaggerModule.setup('api/messages/docs', app, swagger_1.SwaggerModule.createDocument(app, cfg));
    await app.startAllMicroservices();
    await app.listen(process.env.PORT || 3004, '0.0.0.0');
    console.log(`Message Service :${process.env.PORT || 3004}`);
}
bootstrap();
//# sourceMappingURL=main.js.map