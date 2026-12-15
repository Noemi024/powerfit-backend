import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Clase } from './clase.entity';
import { Socio } from '../socios/socio.entity';
import { ActualizarClaseDto, CrearClaseDto } from './dto/clase.dto';

const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

@Injectable()
export class ClasesService {
  constructor(
    @InjectRepository(Clase)
    private readonly repo: Repository<Clase>,
    @InjectRepository(Socio)
    private readonly socios: Repository<Socio>,
  ) {}

  // Respuesta pública: incluye cuántos socios hay inscritos y sus nombres
  private aRespuesta(clase: Clase) {
    const inscritos = clase.socios ?? [];
    return {
      id: clase.id,
      nombre: clase.nombre,
      instructor: clase.instructor,
      horario: clase.horario,
      cupoMaximo: clase.cupoMaximo,
      eliminada: clase.eliminada,
      inscritos: inscritos.length,
      libres: clase.cupoMaximo - inscritos.length,
      sociosInscritos: inscritos.map((s) => ({ id: s.id, nombre: s.nombre })),
    };
  }

  async listar({ buscar, eliminadas }: { buscar?: string; eliminadas: boolean }) {
    const clases = await this.repo.find({
      where: { eliminada: eliminadas },
      relations: { socios: true },
      order: { creadoEn: 'DESC' },
    });

    const texto = buscar ? normalizar(buscar) : '';
    const filtradas = texto
      ? clases.filter((c) => normalizar(c.nombre).includes(texto) || normalizar(c.instructor).includes(texto))
      : clases;

    return filtradas.map((c) => this.aRespuesta(c));
  }

  async buscarPorId(id: string): Promise<Clase> {
    const clase = await this.repo.findOne({ where: { id }, relations: { socios: true } });
    if (!clase) {
      throw new NotFoundException('No existe una clase con ese identificador.');
    }
    return clase;
  }

  async ver(id: string) {
    return this.aRespuesta(await this.buscarPorId(id));
  }

  async crear(dto: CrearClaseDto) {
    const nombre = dto.nombre.trim().replace(/\s+/g, ' ');
    const horario = dto.horario.trim();

    // No puede haber dos clases activas con el mismo nombre y horario
    const existentes = await this.repo.find({ where: { eliminada: false } });
    const duplicada = existentes.some(
      (c) => normalizar(c.nombre) === normalizar(nombre) && normalizar(c.horario) === normalizar(horario),
    );
    if (duplicada) {
      throw new ConflictException('Ya existe una clase con ese nombre y horario.');
    }

    const clase = await this.repo.save(
      this.repo.create({
        nombre,
        instructor: dto.instructor.trim().replace(/\s+/g, ' '),
        horario,
        cupoMaximo: dto.cupoMaximo,
        eliminada: false,
        socios: [],
      }),
    );
    return this.ver(clase.id);
  }

  async actualizar(id: string, dto: ActualizarClaseDto) {
    const clase = await this.buscarPorId(id);
    const cambios: Partial<Clase> = {};

    if (dto.nombre !== undefined) cambios.nombre = dto.nombre.trim().replace(/\s+/g, ' ');
    if (dto.instructor !== undefined) cambios.instructor = dto.instructor.trim().replace(/\s+/g, ' ');
    if (dto.horario !== undefined) cambios.horario = dto.horario.trim();

    if (dto.cupoMaximo !== undefined) {
      // No se puede reducir el cupo por debajo de los socios ya inscritos
      if (dto.cupoMaximo < clase.socios.length) {
        throw new BadRequestException(
          `No puedes poner un cupo menor a los ${clase.socios.length} socios ya inscritos.`,
        );
      }
      cambios.cupoMaximo = dto.cupoMaximo;
    }

    if (Object.keys(cambios).length > 0) {
      await this.repo.update(clase.id, cambios);
    }
    return this.ver(id);
  }

  // Eliminación lógica: la clase se marca, no se borra
  async eliminar(id: string) {
    await this.buscarPorId(id);
    await this.repo.update(id, { eliminada: true });
    return this.ver(id);
  }

  async restaurar(id: string) {
    await this.buscarPorId(id);
    await this.repo.update(id, { eliminada: false });
    return this.ver(id);
  }

  async inscribir(claseId: string, socioId: string) {
    const clase = await this.buscarPorId(claseId);
    const socio = await this.socios.findOne({ where: { id: socioId } });
    if (!socio) {
      throw new NotFoundException('No existe un socio con ese identificador.');
    }
    if (socio.eliminado) {
      throw new BadRequestException('Este socio está eliminado y no puede inscribirse.');
    }
    if (socio.estado !== 'Activo') {
      throw new BadRequestException('Solo los socios activos pueden inscribirse en clases.');
    }
    if (clase.eliminada) {
      throw new BadRequestException('Esta clase está eliminada.');
    }
    if (clase.socios.some((s) => s.id === socio.id)) {
      throw new ConflictException('El socio ya está inscrito en esta clase.');
    }
    if (clase.socios.length >= clase.cupoMaximo) {
      throw new BadRequestException('La clase no tiene cupos libres.');
    }

    clase.socios.push(socio);
    await this.repo.save(clase);
    return this.ver(claseId);
  }

  async quitar(claseId: string, socioId: string) {
    const clase = await this.buscarPorId(claseId);
    clase.socios = clase.socios.filter((s) => s.id !== socioId);
    await this.repo.save(clase);
    return this.ver(claseId);
  }
}