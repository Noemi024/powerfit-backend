import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { RolUsuario, Usuario } from './usuario.entity';

@Injectable()
export class UsuariosService implements OnModuleInit {
  constructor(
    @InjectRepository(Usuario)
    private readonly repo: Repository<Usuario>,
  ) {}

  // Al arrancar, crea las cuentas de prueba si la tabla está vacía
  async onModuleInit() {
    const cantidad = await this.repo.count();
    if (cantidad > 0) return;

    await this.repo.save([
      {
        usuario: 'admin',
        correo: 'admin@powerfit.com',
        claveHash: await bcrypt.hash('Admin123*', 10),
        rol: 'administrativo',
      },
      {
        usuario: 'socio',
        correo: 'socio@powerfit.com',
        claveHash: await bcrypt.hash('Socio123*', 10),
        rol: 'socio',
      },
    ]);
    console.log('Cuentas de prueba creadas: admin y socio');
  }

  buscarPorUsuario(usuario: string) {
    return this.repo.findOne({ where: { usuario } });
  }

  buscarPorCorreo(correo: string) {
    return this.repo.findOne({ where: { correo } });
  }

  crear(datos: { usuario: string; correo: string; claveHash: string; rol: RolUsuario }) {
    return this.repo.save(this.repo.create(datos));
  }

  actualizarIntentos(
    id: string,
    datos: { intentosFallidos: number; bloqueadoHasta: Date | null },
  ) {
    return this.repo.update(id, datos);
  }

  // Activa o desactiva una cuenta. Una cuenta inactiva no puede iniciar sesión.
  actualizarActivo(id: string, activo: boolean) {
    return this.repo.update(id, { activo });
  }
    actualizarClave(id: string, claveHash: string) {
    return this.repo.update(id, { claveHash, intentosFallidos: 0, bloqueadoHasta: null });
  }
}