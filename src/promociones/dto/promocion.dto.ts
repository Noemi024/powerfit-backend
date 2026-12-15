import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
export const TIPOS_PROMO = ['Descuento por porcentaje', '2x1', 'Descuento fijo', 'Beneficio extra'];
export const PLANES_PROMO = ['Todos los planes', 'Mensual', 'Trimestral', 'Anual VIP'];

export class CrearPromocionDto {
  @ApiProperty({ example: '2x1 en el Plan Trimestral' })
  @IsString()
  @MinLength(3, { message: 'El título debe tener al menos 3 caracteres.' })
  @MaxLength(80, { message: 'El título no puede tener más de 80 caracteres.' })
  titulo: string;

  @ApiPropertyOptional({ example: 'Válido durante todo el mes.' })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'La descripción no puede tener más de 200 caracteres.' })
  descripcion?: string;

  @ApiProperty({ enum: TIPOS_PROMO, example: '2x1' })
  @IsIn(TIPOS_PROMO, { message: 'El tipo de promoción no es válido.' })
  tipo: string;

  @ApiProperty({ enum: PLANES_PROMO, example: 'Trimestral' })
  @IsIn(PLANES_PROMO, { message: 'El plan no es válido.' })
  plan: string;

  @ApiProperty({ example: '2026-12-01' })
  @Matches(FECHA, { message: 'La fecha de inicio debe tener formato AAAA-MM-DD.' })
  inicio: string;

  @ApiProperty({ example: '2026-12-31' })
  @Matches(FECHA, { message: 'La fecha final debe tener formato AAAA-MM-DD.' })
  fin: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  repetirAnual?: boolean;
}

export class ActualizarPromocionDto extends PartialType(CrearPromocionDto) {}