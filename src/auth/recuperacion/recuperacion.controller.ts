import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RecuperacionService } from './recuperacion.service';
import { CambiarClaveDto, SolicitarRecuperacionDto, VerificarCodigoDto } from '../dto/recuperacion.dto';

@ApiTags('Autenticación')
@Controller('auth/recuperar')
export class RecuperacionController {
  constructor(private readonly recuperacionService: RecuperacionService) {}

  @Post('solicitar')
  @ApiOperation({ summary: 'Paso 1: pedir un código de recuperación' })
  solicitar(@Body() dto: SolicitarRecuperacionDto) {
    return this.recuperacionService.solicitar(dto.identificador);
  }

  @Post('verificar')
  @ApiOperation({ summary: 'Paso 2: verificar el código de 6 dígitos' })
  verificar(@Body() dto: VerificarCodigoDto) {
    return this.recuperacionService.verificar(dto.identificador, dto.codigo);
  }

  @Post('cambiar')
  @ApiOperation({ summary: 'Paso 3: crear la nueva contraseña' })
  cambiar(@Body() dto: CambiarClaveDto) {
    return this.recuperacionService.cambiar(dto.identificador, dto.nuevaClave);
  }
}