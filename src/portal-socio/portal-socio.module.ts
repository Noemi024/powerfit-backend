import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Clase } from '../clases/clase.entity';
import { Socio } from '../socios/socio.entity';
import { PortalSocioController } from './portal-socio.controller';
import { PortalSocioService } from './portal-socio.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Socio, Clase]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET') ?? 'cambiar-esta-clave',
        signOptions: { expiresIn: '8h' },
      }),
    }),
  ],
  controllers: [PortalSocioController],
  providers: [PortalSocioService],
})
export class PortalSocioModule {}