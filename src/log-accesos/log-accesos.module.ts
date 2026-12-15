import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogAcceso } from './log-acceso.entity';
import { LogAccesosController } from './log-accesos.controller';
import { LogAccesosService } from './log-accesos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([LogAcceso]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET') ?? 'cambiar-esta-clave',
        signOptions: { expiresIn: '8h' },
      }),
    }),
  ],
  controllers: [LogAccesosController],
  providers: [LogAccesosService],
  exports: [LogAccesosService],
})
export class LogAccesosModule {}