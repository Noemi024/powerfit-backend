import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuariosModule } from './usuarios/usuarios.module';
import { AuthModule } from './auth/auth.module';
import { SociosModule } from './socios/socios.module';
import { ClasesModule } from './clases/clases.module';
import { PagosModule } from './pagos/pagos.module';
import { PromocionesModule } from './promociones/promociones.module';
import { LogAccesosModule } from './log-accesos/log-accesos.module';
import { RecuperacionModule } from './auth/recuperacion/recuperacion.module';
import { PortalSocioModule } from './portal-socio/portal-socio.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isSsl = config.get<string>('DB_SSL') === 'true';

        return {
          type: 'postgres',
          host: config.get<string>('DB_HOST'),
          port: Number(config.get('DB_PORT')) || 5432,
          username: config.get<string>('DB_USER'),
          password: config.get<string>('DB_PASSWORD'),
          database: config.get<string>('DB_NAME'),
          autoLoadEntities: true,
          // Crea las tablas automáticamente. Solo para desarrollo.
          synchronize: true,
          ssl: isSsl ? { rejectUnauthorized: false } : false,
          extra: isSsl ? { ssl: { rejectUnauthorized: false } } : {},
        };
      },
    }),
    UsuariosModule,
    AuthModule,
    SociosModule,
    ClasesModule,
    PagosModule,
    PromocionesModule,
    LogAccesosModule,
    RecuperacionModule,
    PortalSocioModule,
  ],
})
export class AppModule {}