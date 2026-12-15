import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ActualizarSocioDto {
  @ApiPropertyOptional({ example: 'Ana Quispe Mamani' })
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres.' })
  @MaxLength(60, { message: 'El nombre no puede tener más de 60 caracteres.' })
  @Matches(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(\s+[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)+$/, {
    message: 'Escribe nombre y apellido, solo con letras.',
  })
  nombre?: string;

  @ApiPropertyOptional({ example: '8452190 LP' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{6,8}\s*(LP|CB|SC|OR|PT|TJ|CH|BE|PD)$/i, {
    message: 'La C.I. debe tener de 6 a 8 números y la sigla del departamento (ej: 8452190 LP).',
  })
  ci?: string;

  @ApiPropertyOptional({ example: '71548920' })
  @IsOptional()
  @IsString()
  @Matches(/^$|^[67]\d{7}$/, {
    message: 'El celular debe tener 8 dígitos y empezar con 6 o 7.',
  })
  telefono?: string;

  @ApiPropertyOptional({ enum: ['Mensual', 'Trimestral', 'Anual VIP'] })
  @IsOptional()
  @IsIn(['Mensual', 'Trimestral', 'Anual VIP'], {
    message: 'El plan debe ser Mensual, Trimestral o Anual VIP.',
  })
  plan?: string;

  @ApiPropertyOptional({ enum: ['Activo', 'Inactivo'] })
  @IsOptional()
  @IsIn(['Activo', 'Inactivo'], { message: 'El estado debe ser Activo o Inactivo.' })
  estado?: 'Activo' | 'Inactivo';
}