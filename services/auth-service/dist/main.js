"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const microservices_1 = require("@nestjs/microservices");
const swagger_1 = require("@nestjs/swagger");
const app_module_1 = require("./app.module");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.setGlobalPrefix('api');
    app.enableCors({ origin: process.env.FRONTEND_URL || '*', credentials: true });
    app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, transform: true }));
    app.connectMicroservice({
        transport: microservices_1.Transport.KAFKA,
        options: {
            client: {
                clientId: 'auth-service',
                brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
                retry: { retries: 10 },
            },
            consumer: { groupId: 'auth-service-consumer', allowAutoTopicCreation: true },
            producer: { allowAutoTopicCreation: true },
        },
    });
    const cfg = new swagger_1.DocumentBuilder().setTitle('Auth Service').addBearerAuth().build();
    swagger_1.SwaggerModule.setup('api/auth/docs', app, swagger_1.SwaggerModule.createDocument(app, cfg));
    await app.startAllMicroservices();
    await app.listen(process.env.PORT || 3003, '0.0.0.0');
}
bootstrap();
//# sourceMappingURL=main.js.map