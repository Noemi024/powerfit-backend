import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsUUID } from 'class-validator';
import { PLANES } from '../precios';

export const METODOS_PAGO = ['Efectivo', 'Transferencia QR', 'Tarjeta Débito/Crédito'];

export class RegistrarPagoDto {
  @ApiProperty({ example: '0304b599-e95c-4348-abd7-b069ffaa48fd' })
  @IsUUID('all', { message: 'El identificador del socio no es válido.' })
  socioId: string;

  @ApiProperty({ enum: PLANES, example: 'Mensual' })
  @IsIn(PLANES, { message: 'El plan debe ser Mensual, Trimestral o Anual VIP.' })
  plan: string;

  @ApiProperty({ enum: METODOS_PAGO, example: 'Efectivo' })
  @IsIn(METODOS_PAGO, { message: 'El método de pago no es válido.' })
  metodo: string;
}