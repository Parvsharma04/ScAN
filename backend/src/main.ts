import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AppConfigService } from './config/config.service';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(AppConfigService);
  config.validateConfig();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Native apps don't send an Origin header, so CORS only matters for the web build.
  const origins = config.corsOrigins;
  app.enableCors({ origin: origins.length > 0 ? origins : true });
  app.enableShutdownHooks();

  await app.listen(config.port, '0.0.0.0');
  Logger.log(
    `ScAN API listening on port ${config.port} (${config.nodeEnv})`,
    'Bootstrap',
  );
}

void bootstrap();
