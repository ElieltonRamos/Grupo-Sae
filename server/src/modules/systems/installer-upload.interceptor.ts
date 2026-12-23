import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { rm } from 'fs/promises';
import { join, resolve } from 'path';
import { finalize } from 'rxjs';

const Upload = FileInterceptor('file', {
  limits: { fileSize: 95 * 1024 * 1024, files: 1, fields: 1, fieldSize: 1024 },
});

/** Grava o upload direto em disco, sem carregar o arquivo em memória. */
@Injectable()
export class InstallerUploadInterceptor implements NestInterceptor {
  private readonly upload: NestInterceptor;

  constructor(config: ConfigService) {
    const root = resolve(config.getOrThrow<string>('UPLOAD_DIR'));
    this.upload = new Upload({ dest: join(root, 'tmp') });
  }

  async intercept(context: ExecutionContext, next: CallHandler) {
    let response;

    try {
      response = await this.upload.intercept(context, next);
    } catch (error) {
      if (error instanceof PayloadTooLargeException) {
        throw new PayloadTooLargeException('O arquivo excede 95 MB');
      }
      throw new BadRequestException('Envio de arquivo inválido');
    }

    const request = context.switchToHttp().getRequest<{ file?: { path: string } }>();

    // Remove o temporário se o envio for recusado (se foi aceito, ele já foi movido)
    return response.pipe(
      finalize(() => {
        if (request.file) void rm(request.file.path, { force: true }).catch(() => undefined);
      }),
    );
  }
}