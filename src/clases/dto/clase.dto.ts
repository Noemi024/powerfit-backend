import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

// Días válidos separados por guion, seguidos de " | " y la hora (HH:MM)
const REGEX_HORARIO =
  /^(Lun|Mar|Mié|Mie|Jue|Vie|Sáb|Sab|Dom)(\s*-\s*(Lun|Mar|Mié|Mie|Jue|Vie|Sáb|Sab|Dom))*\s*\|\s*([01]\d|2[0-3]):[0-5]\d$/;

const MENSAJE_HORARIO = 'Usa el formato "Días | HH:MM", por ejemplo: Lun - Mié - Vie | 07:00';

export class CrearClaseDto {
  @ApiProperty({ example: 'CrossFit Intensivo' })
  @IsString()
  @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres.' })
  @MaxLength(40, { message: 'El nombre no puede tener más de 40 caracteres.' })
  @Matches(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9 &-]+$/, {
    message: 'Solo se permiten letras, números, espacios, & y guiones.',
  })
  nombre: string;

  @ApiProperty({ example: 'Prof. Rodrigo Paz' })
  @IsString()
  @IsNotEmpty({ message: 'El instructor es obligatorio.' })
  @MinLength(3, { message: 'El nombre del instructor debe tener al menos 3 caracteres.' })
  @MaxLength(60, { message: 'El nombre del instructor no puede tener más de 60 caracteres.' })
  @Matches(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü. ]+$/, {
    message: 'El instructor solo puede tener letras, espacios y puntos.',
  })
  instructor: string;

  @ApiProperty({ example: 'Lun - Mié - Vie | 07:00' })
  @IsString()
  @Matches(REGEX_HORARIO, { message: MENSAJE_HORARIO })
  horario: string;

  @ApiProperty({ example: 10, minimum: 1, maximum: 50 })
  @IsInt({ message: 'El cupo debe ser un número entero.' })
  @Min(1, { message: 'El cupo debe estar entre 1 y 50 personas.' })
  @Max(50, { message: 'El cupo debe estar entre 1 y 50 personas.' })
  cupoMaximo: number;
}

export class ActualizarClaseDto {
  @ApiPropertyOptional({ example: 'Spinning & Cardio' })
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres.' })
  @MaxLength(40, { message: 'El nombre no puede tener más de 40 caracteres.' })
  @Matches(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9 &-]+$/, {
    message: 'Solo se permiten letras, números, espacios, & y guiones.',
  })
  nombre?: string;

  @ApiPropertyOptional({ example: 'Profa. Andrea Flores' })
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'El nombre del instructor debe tener al menos 3 caracteres.' })
  @MaxLength(60, { message: 'El nombre del instructor no puede tener más de 60 caracteres.' })
  @Matches(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü. ]+$/, {
    message: 'El instructor solo puede tener letras, espacios y puntos.',
  })
  instructor?: string;

  @ApiPropertyOptional({ example: 'Mar - Jue | 18:30' })
  @IsOptional()
  @IsString()
  @Matches(REGEX_HORARIO, { message: MENSAJE_HORARIO })
  horario?: string;

  @ApiPropertyOptional({ example: 8 })
  @IsOptional()
  @IsInt({ message: 'El cupo debe ser un número entero.' })
  @Min(1, { message: 'El cupo debe estar entre 1 y 50 personas.' })
  @Max(50, { message: 'El cupo debe estar entre 1 y 50 personas.' })
  cupoMaximo?: number;
}