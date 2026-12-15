import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { Socio } from '../socios/socio.entity';
import { Clase } from './clase.entity';
import { ClasesController } from './clases.controller';
import { ClasesService } from './clases.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Clase, Socio]),
    UsuariosModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET') ?? 'cambiar-esta-clave',
        signOptions: { expiresIn: '8h' },
      }),
    }),
  ],
  controllers: [ClasesController],
  providers: [ClasesService],
  exports: [ClasesService],
})
export class ClasesModule {}