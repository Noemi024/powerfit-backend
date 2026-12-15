import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegistroDto } from './dto/registro.dto';
import { Roles } from './decorators/roles.decorator';
import { JwtAuthGuard, UsuarioToken } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

// Toma la IP real de la petición (si hay proxy, usa la cabecera x-forwarded-for)
const obtenerIp = (req: Request): string => {
  const reenviada = req.headers['x-forwarded-for'];
  if (typeof reenviada === 'string' && reenviada.length > 0) {
    return reenviada.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'Desconocida';
};

// Extrae el nombre del navegador a partir del encabezado User-Agent
const obtenerNavegador = (req: Request): string => {
  const ua = req.headers['user-agent'] ?? '';
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('OPR/') || ua.includes('Opera')) return 'Opera';
  if (ua.includes('Chrome/')) return 'Chrome';
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('Safari/')) return 'Safari';
  return 'Desconocido';
};

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('registro')
  @ApiOperation({ summary: 'Registrar un nuevo socio con su cuenta de acceso' })
  registro(@Body() dto: RegistroDto) {
    return this.authService.registro(dto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión y obtener token' })
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto.usuario, dto.clave, {
      ip: obtenerIp(req),
      navegador: obtenerNavegador(req),
    });
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cerrar sesión y registrar la salida (cualquier rol)' })
  logout(@Req() req: Request & { user: UsuarioToken }) {
    return this.authService.logout(req.user, {
      ip: obtenerIp(req),
      navegador: obtenerNavegador(req),
    });
  }

  @Get('perfil')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Datos del usuario con sesión activa (cualquier rol)' })
  perfil(@Req() req: Request & { user: UsuarioToken }) {
    return req.user;
  }

  @Get('solo-administrativo')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('administrativo')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Solo para el administrador' })
  soloAdministrativo(@Req() req: Request & { user: UsuarioToken }) {
    return { mensaje: 'Acceso concedido al administrador', usuario: req.user.usuario };
  }
}