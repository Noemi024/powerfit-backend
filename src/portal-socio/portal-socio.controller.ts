import { Controller, Get, Param, ParseUUIDPipe, Post, Delete, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard, UsuarioToken } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PortalSocioService } from './portal-socio.service';
import { Usuario } from '../usuarios/usuario.entity';

// Todas las rutas son solo para socios
@ApiTags('Área de socio')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('socio')
@Controller('portal-socio')
export class PortalSocioController {
  constructor(private readonly portal: PortalSocioService) {}

  // El servicio necesita la cuenta completa, así que la reconstruimos desde el token
  private cuenta(req: Request & { user: UsuarioToken }): Usuario {
    return { id: req.user.sub } as Usuario;
  }

  @Get('membresia')
  @ApiOperation({ summary: 'Ver mi membresía' })
  membresia(@Req() req: Request & { user: UsuarioToken }) {
    return this.portal.miMembresia(this.cuenta(req));
  }

  @Get('clases')
  @ApiOperation({ summary: 'Clases disponibles con cupos' })
  clases(@Req() req: Request & { user: UsuarioToken }) {
    return this.portal.clasesDisponibles(this.cuenta(req));
  }

  @Get('mis-clases')
  @ApiOperation({ summary: 'Mis clases inscritas y próxima sesión' })
  misClases(@Req() req: Request & { user: UsuarioToken }) {
    return this.portal.misClases(this.cuenta(req));
  }

  @Post('clases/:id/inscribirse')
  @ApiOperation({ summary: 'Inscribirme en una clase' })
  inscribirse(@Param('id', ParseUUIDPipe) id: string, @Req() req: Request & { user: UsuarioToken }) {
    return this.portal.inscribirse(this.cuenta(req), id);
  }

  @Delete('clases/:id/inscribirse')
  @ApiOperation({ summary: 'Cancelar mi inscripción (mínimo 24 horas antes)' })
  cancelar(@Param('id', ParseUUIDPipe) id: string, @Req() req: Request & { user: UsuarioToken }) {
    return this.portal.cancelar(this.cuenta(req), id);
  }
}