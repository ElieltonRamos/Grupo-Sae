import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../common/database/prisma.service';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

const INVALID_CREDENTIALS = 'Email ou senha inválidos';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  // Login é público: não recebe actor. Nunca logar email, senha nem token.
  async login(email: string, password: string): Promise<{ accessToken: string }> {
    const user = await this.prisma.client.adminUser.findUnique({ where: { email } }); // sem include

    if (!user) {
      this.logger.warn('Login negado: usuário não encontrado');
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    if (!user.active) {
      this.logger.warn(`Login negado: usuário inativo (id=${user.id})`);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      this.logger.warn(`Login negado: senha inválida (id=${user.id})`);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };

    const accessToken = await this.jwtService.signAsync(payload);

    this.logger.log(`Login realizado (id=${user.id})`);

    return { accessToken };
  }
}
