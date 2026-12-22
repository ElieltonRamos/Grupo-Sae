import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { logStartup } from './common/utils/startup-log.js';
import { version } from '../package.json';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // Atrás do túnel Cloudflare: o limite por IP precisa do IP real do cliente
  app.set('trust proxy', 'loopback');

  app.enableCors({ origin: config.getOrThrow<string>('CORS_ORIGIN') });

  logStartup(version);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();

  if (config.getOrThrow<string>('ENVIRONMENT') !== 'production') {
    const document = new DocumentBuilder().setTitle('Grupo Sae API').addBearerAuth().build();
    SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, document));
  }

  const port = config.getOrThrow<number>('PORT');
  await app.listen(port);
  new Logger('Bootstrap').log(`API iniciada (porta=${port})`);
}

void bootstrap();
