import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Socio } from './socio.entity';
import { Usuario } from '../usuarios/usuario.entity';
import { UsuariosService } from '../usuarios/usuarios.service';
import { ActualizarSocioDto } from './dto/actualizar-socio.dto';

// Formato de C.I.: "8452190 LP"
const normalizarCI = (valor: string) =>
  valor.trim().toUpperCase().replace(/^(\d+)\s*([A-Z]{2})$/, '$1 $2');

@Injectable()
export class SociosService {
  constructor(
    @InjectRepository(Socio)
    private readonly repo: Repository<Socio>,
    private readonly usuariosService: UsuariosService,
  ) {}

  // Respuesta pública: nunca se devuelve la cuenta con su contraseña encriptada
  private aRespuesta(socio: Socio) {
    return {
      id: socio.id,
      nombre: socio.nombre,
      ci: socio.ci,
      telefono: socio.telefono,
      plan: socio.plan,
      estado: socio.estado,
      eliminado: socio.eliminado,
      usuario: socio.usuario ? socio.usuario.usuario : null,
      creadoEn: socio.creadoEn,
    };
  }

  async listar({ buscar, eliminados }: { buscar?: string; eliminados: boolean }) {
    const socios = await this.repo.find({
      where: { eliminado: eliminados },
      relations: { usuario: true },
      order: { creadoEn: 'DESC' },
    });

    const texto = buscar?.trim().toLowerCase();
    const filtrados = texto
      ? socios.filter(
          (s) => s.nombre.toLowerCase().includes(texto) || s.ci.toLowerCase().includes(texto),
        )
      : socios;

    return filtrados.map((s) => this.aRespuesta(s));
  }

  async buscarPorId(id: string): Promise<Socio> {
    const socio = await this.repo.findOne({
      where: { id },
      relations: { usuario: true },
    });
    if (!socio) {
      throw new NotFoundException('No existe un socio con ese identificador.');
    }
    return socio;
  }

  async ver(id: string) {
    return this.aRespuesta(await this.buscarPorId(id));
  }

  buscarPorCI(ci: string) {
    return this.repo.findOne({ where: { ci } });
  }

  crear(datos: { nombre: string; ci: string; telefono: string | null; usuario: Usuario }) {
    return this.repo.save(this.repo.create(datos));
  }

  async actualizar(id: string, dto: ActualizarSocioDto) {
    await this.buscarPorId(id);
    const cambios: Partial<Socio> = {};

    if (dto.nombre !== undefined) {
      cambios.nombre = dto.nombre.trim().replace(/\s+/g, ' ');
    }

    if (dto.ci !== undefined) {
      const ci = normalizarCI(dto.ci);
      const otro = await this.buscarPorCI(ci);
      if (otro && otro.id !== id) {
        throw new ConflictException('Ya existe un socio con esa C.I.');
      }
      cambios.ci = ci;
    }

    if (dto.telefono !== undefined) {
      cambios.telefono = dto.telefono.trim() || null;
    }

    if (dto.plan !== undefined) {
      cambios.plan = dto.plan;
    }

    if (dto.estado !== undefined) {
      cambios.estado = dto.estado;
    }

    if (Object.keys(cambios).length > 0) {
      await this.repo.update(id, cambios);
    }

    return this.ver(id);
  }

  // Eliminación lógica: el socio no se borra, se marca y su cuenta se desactiva
  async eliminar(id: string) {
    const socio = await this.buscarPorId(id);
    await this.repo.update(id, { eliminado: true });
    if (socio.usuario) {
      await this.usuariosService.actualizarActivo(socio.usuario.id, false);
    }
    return this.ver(id);
  }

  async restaurar(id: string) {
    const socio = await this.buscarPorId(id);
    await this.repo.update(id, { eliminado: false });
    if (socio.usuario) {
      await this.usuariosService.actualizarActivo(socio.usuario.id, true);
    }
    return this.ver(id);
  }
}