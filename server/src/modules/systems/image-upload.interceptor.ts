import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

const Upload = FileInterceptor('file', {
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 3, fieldSize: 1024 },
});

@Injectable()
export class ImageUploadInterceptor implements NestInterceptor {
  private readonly upload = new Upload();

  async intercept(context: ExecutionContext, next: CallHandler) {
    try {
      return await this.upload.intercept(context, next);
    } catch (error) {
      if (error instanceof PayloadTooLargeException) {
        throw new PayloadTooLargeException('A imagem excede 2 MB');
      }
      throw new BadRequestException('Envio de imagem inválido');
    }
  }
}