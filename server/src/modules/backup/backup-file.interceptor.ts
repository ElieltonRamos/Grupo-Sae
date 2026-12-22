import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const Upload = FileInterceptor('file', {
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 2, fieldSize: 1024 },
});

/** FileInterceptor com as mensagens de erro do upload em português. */
@Injectable()
export class BackupFileInterceptor implements NestInterceptor {
  private readonly upload = new Upload();

  async intercept(context: ExecutionContext, next: CallHandler) {
    try {
      return await this.upload.intercept(context, next);
    } catch (error) {
      if (error instanceof PayloadTooLargeException) {
        throw new PayloadTooLargeException('O arquivo excede 10 MB');
      }
      throw new BadRequestException('Envio de arquivo inválido');
    }
  }
}