import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

export interface UsuarioToken {
  sub: string;
  usuario: string;
  rol: 'administrativo' | 'socio';
}

// Revisa que la petición traiga un token válido en el encabezado Authorization
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extraerToken(request);

    if (!token) {
      throw new UnauthorizedException('Debes iniciar sesión para acceder a este recurso.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<UsuarioToken>(token);
      // Guarda los datos del usuario para usarlos en el controlador
      (request as Request & { user: UsuarioToken }).user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('La sesión no es válida o venció. Inicia sesión de nuevo.');
    }
  }

  private extraerToken(request: Request): string | undefined {
    const [tipo, token] = request.headers.authorization?.split(' ') ?? [];
    return tipo === 'Bearer' ? token : undefined;
  }
}