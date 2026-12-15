import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { LogAccesosService } from './log-accesos.service';
import type { EventoAcceso } from './log-acceso.entity';

// Solo el administrador puede ver el log
@ApiTags('Log de accesos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrativo')
@Controller('log-accesos')
export class LogAccesosController {
  constructor(private readonly logService: LogAccesosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar ingresos y salidas, con filtro de fechas y evento' })
  @ApiQuery({ name: 'desde', required: false, description: 'Fecha inicial AAAA-MM-DD' })
  @ApiQuery({ name: 'hasta', required: false, description: 'Fecha final AAAA-MM-DD' })
  @ApiQuery({ name: 'evento', required: false, enum: ['Ingreso', 'Salida'] })
  listar(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('evento') evento?: EventoAcceso,
  ) {
    return this.logService.listar({ desde, hasta, evento });
  }
}