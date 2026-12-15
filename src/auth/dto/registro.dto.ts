import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const SIGLAS = 'LP|CB|SC|OR|PT|TJ|CH|BE|PD';

export class RegistroDto {
  @ApiProperty({ example: 'Ana Quispe' })
  @IsString()
  @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres.' })
  @MaxLength(60, { message: 'El nombre no puede tener más de 60 caracteres.' })
  @Matches(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(\s+[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)+$/, {
    message: 'Escribe nombre y apellido, solo con letras.',
  })
  nombre: string;

  @ApiProperty({ example: '8452190 LP' })
  @IsString()
  @Matches(new RegExp(`^\\d{6,8}\\s*(${SIGLAS})$`, 'i'), {
    message: 'La C.I. debe tener de 6 a 8 números y la sigla del departamento (ej: 8452190 LP).',
  })
  ci: string;

  @ApiProperty({ example: '71548920', required: false })
  @Matches(/^$|^[67]\d{7}$/, {
    message: 'El celular debe tener 8 dígitos y empezar con 6 o 7.',
  })
  telefono?: string;

  @ApiProperty({ example: 'ana.quispe' })
  @IsString()
  @Matches(/^[a-zA-Z0-9_]{3,30}$/, {
    message: 'El usuario debe tener de 3 a 30 letras, números o guion bajo, sin espacios.',
  })
  usuario: string;

  @ApiProperty({ example: 'ana@correo.com' })
  @IsEmail({}, { message: 'Escribe un correo válido (ej: nombre@correo.com).' })
  @MaxLength(120)
  correo: string;

  @ApiProperty({ example: 'Gym2026x' })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'La contraseña debe incluir letras y números.',
  })
  clave: string;
}