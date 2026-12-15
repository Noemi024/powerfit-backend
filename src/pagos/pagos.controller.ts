import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PagosService } from './pagos.service';
import { RegistrarPagoDto } from './dto/pago.dto';

// Todas las rutas de pagos son solo para el administrador
@ApiTags('Pagos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrativo')
@Controller('pagos')
export class PagosController {
  constructor(private readonly pagosService: PagosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar pagos, con filtro de fechas' })
  @ApiQuery({ name: 'eliminados', required: false, description: 'Escribe true para ver los eliminados' })
  @ApiQuery({ name: 'desde', required: false, description: 'Fecha inicial AAAA-MM-DD' })
  @ApiQuery({ name: 'hasta', required: false, description: 'Fecha final AAAA-MM-DD' })
  listar(
    @Query('eliminados') eliminados?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.pagosService.listar({ eliminados: eliminados === 'true', desde, hasta });
  }

  @Get('resumen')
  @ApiOperation({ summary: 'Total recaudado y total por plan' })
  resumen() {
    return this.pagosService.resumen();
  }

  @Post()
  @ApiOperation({ summary: 'Registrar un pago (monto según el plan)' })
  registrar(@Body() dto: RegistrarPagoDto) {
    return this.pagosService.registrar(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver un pago' })
  ver(@Param('id', ParseUUIDPipe) id: string) {
    return this.pagosService.ver(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un pago (lógica, se puede restaurar)' })
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.pagosService.eliminar(id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Restaurar un pago eliminado' })
  restaurar(@Param('id', ParseUUIDPipe) id: string) {
    return this.pagosService.restaurar(id);
  }
}