import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AppConfigService } from './config/config.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable validation pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Enable CORS with specific options
  app.enableCors({
    origin: [
      'http://localhost:8081', // Expo Web
      'http://localhost:19006', // Expo Web (alternative)
      'http://localhost:3000', // React default
      'http://192.168.1.61:8081', // Expo Web on LAN (old)
      'http://192.168.1.40:8081', // Expo Web on LAN (current)
    ],
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  // Get config service
  const configService = app.get(AppConfigService);

  // Validate critical configurations
  configService.validateConfig();

  const port = configService.port;
  await app.listen(port);
  console.log(`✅ Application is running on: http://localhost:${port}`);
  console.log(`📝 Environment: ${configService.nodeEnv}`);
}
bootstrap();
