import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { SociosService } from './socios.service';
import { ActualizarSocioDto } from './dto/actualizar-socio.dto';

// Todas las rutas de socios son solo para el administrador
@ApiTags('Socios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrativo')
@Controller('socios')
export class SociosController {
  constructor(private readonly sociosService: SociosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar socios, con búsqueda por nombre o C.I.' })
  @ApiQuery({ name: 'buscar', required: false, description: 'Nombre o C.I.' })
  @ApiQuery({ name: 'eliminados', required: false, description: 'Escribe true para ver los eliminados' })
  listar(@Query('buscar') buscar?: string, @Query('eliminados') eliminados?: string) {
    return this.sociosService.listar({ buscar, eliminados: eliminados === 'true' });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver el detalle de un socio' })
  ver(@Param('id', ParseUUIDPipe) id: string) {
    return this.sociosService.ver(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Editar los datos de un socio' })
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarSocioDto) {
    return this.sociosService.actualizar(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un socio (lógica, se puede restaurar)' })
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.sociosService.eliminar(id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Restaurar un socio eliminado' })
  restaurar(@Param('id', ParseUUIDPipe) id: string) {
    return this.sociosService.restaurar(id);
  }
}