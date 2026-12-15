import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { SociosModule } from '../socios/socios.module';
import { LogAccesosModule } from '../log-accesos/log-accesos.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { IntentosIpService } from './intentos-ip.service';

@Module({
  imports: [
    UsuariosModule,
    SociosModule,
    LogAccesosModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET') ?? 'cambiar-esta-clave',
        signOptions: { expiresIn: '8h' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, IntentosIpService],
  exports: [JwtModule],
})
export class AuthModule {}