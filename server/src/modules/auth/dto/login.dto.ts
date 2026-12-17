import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { trim, ValidationMessages } from '../../../common/utils/validation';

export class LoginDto {
  @ApiProperty({ example: 'admin@exemplo.com', description: 'Email do usuário' })
  @trim()
  @IsEmail({}, { message: ValidationMessages.IS_EMAIL('O email') })
  email: string;

  @ApiProperty({ example: 'senha-segura', description: 'Senha do usuário' })
  @IsString({ message: ValidationMessages.IS_STRING('A senha') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('A senha') })
  password: string;
}
