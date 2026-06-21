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
    app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, transform: true }));
    app.enableCors({ origin: process.env.FRONTEND_URL || '*', credentials: true });
    app.connectMicroservice({
        transport: microservices_1.Transport.KAFKA,
        options: {
            client: { clientId: 'user-service', brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','), retry: { retries: 10 } },
            consumer: { groupId: 'user-service-consumer', allowAutoTopicCreation: true },
            producer: { allowAutoTopicCreation: true },
        },
    });
    const cfg = new swagger_1.DocumentBuilder().setTitle('User Service').addBearerAuth().build();
    swagger_1.SwaggerModule.setup('api/user/docs', app, swagger_1.SwaggerModule.createDocument(app, cfg));
    await app.startAllMicroservices();
    await app.listen(process.env.PORT || 3002, '0.0.0.0');
    console.log(`User Service running on :${process.env.PORT || 3002}`);
}
bootstrap();
//# sourceMappingURL=main.js.map