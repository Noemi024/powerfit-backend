import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { Socio } from './socio.entity';
import { SociosController } from './socios.controller';
import { SociosService } from './socios.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Socio]),
    UsuariosModule,
    // Necesario para que los guards de token funcionen dentro de este módulo
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET') ?? 'cambiar-esta-clave',
        signOptions: { expiresIn: '8h' },
      }),
    }),
  ],
  controllers: [SociosController],
  providers: [SociosService],
  exports: [SociosService],
})
export class SociosModule {}