import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PromocionesService } from './promociones.service';
import { ActualizarPromocionDto, CrearPromocionDto } from './dto/promocion.dto';

// Todas las rutas de promociones son solo para el administrador
@ApiTags('Promociones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrativo')
@Controller('promociones')
export class PromocionesController {
  constructor(private readonly promocionesService: PromocionesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar promociones, con búsqueda por título o plan' })
  @ApiQuery({ name: 'buscar', required: false })
  @ApiQuery({ name: 'eliminadas', required: false, description: 'Escribe true para ver las eliminadas' })
  listar(@Query('buscar') buscar?: string, @Query('eliminadas') eliminadas?: string) {
    return this.promocionesService.listar({ buscar, eliminadas: eliminadas === 'true' });
  }

  @Post()
  @ApiOperation({ summary: 'Crear una promoción' })
  crear(@Body() dto: CrearPromocionDto) {
    return this.promocionesService.crear(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver una promoción' })
  ver(@Param('id', ParseUUIDPipe) id: string) {
    return this.promocionesService.ver(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Editar una promoción' })
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarPromocionDto) {
    return this.promocionesService.actualizar(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una promoción (lógica, se puede restaurar)' })
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.promocionesService.eliminar(id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Restaurar una promoción eliminada' })
  restaurar(@Param('id', ParseUUIDPipe) id: string) {
    return this.promocionesService.restaurar(id);
  }
}