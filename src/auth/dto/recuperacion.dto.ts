import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

export class SolicitarRecuperacionDto {
  @ApiProperty({ example: 'socio' })
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu usuario o tu correo.' })
  @MaxLength(120)
  identificador: string;
}

export class VerificarCodigoDto {
  @ApiProperty({ example: 'socio' })
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu usuario o tu correo.' })
  identificador: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6, { message: 'El código debe tener 6 dígitos.' })
  @Matches(/^\d{6}$/, { message: 'El código solo puede tener números.' })
  codigo: string;
}

export class CambiarClaveDto {
  @ApiProperty({ example: 'socio' })
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu usuario o tu correo.' })
  identificador: string;

  @ApiProperty({ example: 'Socio2026x' })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, { message: 'La contraseña debe incluir letras y números.' })
  nuevaClave: string;
}