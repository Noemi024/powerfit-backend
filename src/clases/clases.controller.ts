import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ClasesService } from './clases.service';
import { ActualizarClaseDto, CrearClaseDto } from './dto/clase.dto';

// Todas las rutas de clases son solo para el administrador
@ApiTags('Clases')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrativo')
@Controller('clases')
export class ClasesController {
  constructor(private readonly clasesService: ClasesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar clases, con búsqueda por nombre o instructor' })
  @ApiQuery({ name: 'buscar', required: false })
  @ApiQuery({ name: 'eliminadas', required: false, description: 'Escribe true para ver las eliminadas' })
  listar(@Query('buscar') buscar?: string, @Query('eliminadas') eliminadas?: string) {
    return this.clasesService.listar({ buscar, eliminadas: eliminadas === 'true' });
  }

  @Post()
  @ApiOperation({ summary: 'Crear una clase grupal' })
  crear(@Body() dto: CrearClaseDto) {
    return this.clasesService.crear(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver una clase con sus socios inscritos' })
  ver(@Param('id', ParseUUIDPipe) id: string) {
    return this.clasesService.ver(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Editar una clase' })
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarClaseDto) {
    return this.clasesService.actualizar(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una clase (lógica, se puede restaurar)' })
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.clasesService.eliminar(id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Restaurar una clase eliminada' })
  restaurar(@Param('id', ParseUUIDPipe) id: string) {
    return this.clasesService.restaurar(id);
  }

  @Post(':id/inscribir/:socioId')
  @ApiOperation({ summary: 'Inscribir un socio en la clase (valida cupo y duplicados)' })
  inscribir(@Param('id', ParseUUIDPipe) id: string, @Param('socioId', ParseUUIDPipe) socioId: string) {
    return this.clasesService.inscribir(id, socioId);
  }

  @Delete(':id/inscribir/:socioId')
  @ApiOperation({ summary: 'Quitar un socio de la clase' })
  quitar(@Param('id', ParseUUIDPipe) id: string, @Param('socioId', ParseUUIDPipe) socioId: string) {
    return this.clasesService.quitar(id, socioId);
  }
}