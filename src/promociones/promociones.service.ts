import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Promocion } from './promocion.entity';
import { ActualizarPromocionDto, CrearPromocionDto } from './dto/promocion.dto';

type Estado = 'Vigente' | 'Programada' | 'Vencida';
const DIA_MS = 86400000;

// Convierte "AAAA-MM-DD" en una fecha local a medianoche
const aFecha = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

@Injectable()
export class PromocionesService {
  constructor(
    @InjectRepository(Promocion)
    private readonly repo: Repository<Promocion>,
  ) {}

  private validarFechas(inicio: string, fin: string) {
    const [ai, am, ad] = inicio.split('-').map(Number);
    const [fy, fm, fd] = fin.split('-').map(Number);
    const di = new Date(ai, am - 1, ad);
    const df = new Date(fy, fm - 1, fd);

    // Detecta fechas que no existen, como 31 de abril
    if (di.getMonth() !== am - 1 || di.getDate() !== ad) {
      throw new BadRequestException('La fecha de inicio no existe.');
    }
    if (df.getMonth() !== fm - 1 || df.getDate() !== fd) {
      throw new BadRequestException('La fecha final no existe.');
    }
    if (df < di) {
      throw new BadRequestException('La fecha final no puede ser anterior a la fecha de inicio.');
    }
    if ((df.getTime() - di.getTime()) / DIA_MS > 365) {
      throw new BadRequestException('Una promoción no puede durar más de un año.');
    }
  }

  // Rango de la promoción en un año concreto. Si cruza fin de año (ej: 20/12 al 10/01), el fin cae al año siguiente.
  private rangoEnAnio(p: Promocion, anio: number) {
    const [, mi, di] = p.inicio.split('-').map(Number);
    const [, mf, df] = p.fin.split('-').map(Number);
    const cruza = mf * 100 + df < mi * 100 + di;
    return {
      ini: new Date(anio, mi - 1, di),
      fin: new Date(anio + (cruza ? 1 : 0), mf - 1, df),
    };
  }

  private estado(p: Promocion): Estado {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    if (p.repetirAnual) {
      // Se revisa el año anterior y el actual, por si la promoción cruza fin de año
      const anio = hoy.getFullYear();
      for (const y of [anio - 1, anio]) {
        const { ini, fin } = this.rangoEnAnio(p, y);
        if (hoy >= ini && hoy <= fin) return 'Vigente';
      }
      return 'Programada';
    }

    const ini = aFecha(p.inicio);
    const fin = aFecha(p.fin);
    if (hoy < ini) return 'Programada';
    if (hoy > fin) return 'Vencida';
    return 'Vigente';
  }

  private aRespuesta(p: Promocion) {
    return {
      id: p.id,
      titulo: p.titulo,
      descripcion: p.descripcion,
      tipo: p.tipo,
      plan: p.plan,
      inicio: p.inicio,
      fin: p.fin,
      repetirAnual: p.repetirAnual,
      eliminada: p.eliminada,
      mes: aFecha(p.inicio).getMonth() + 1,
      estado: this.estado(p),
    };
  }

  async listar({ buscar, eliminadas }: { buscar?: string; eliminadas: boolean }) {
    const promos = await this.repo.find({
      where: { eliminada: eliminadas },
      order: { creadoEn: 'DESC' },
    });

    const texto = buscar?.trim().toLowerCase();
    const filtradas = texto
      ? promos.filter((p) => p.titulo.toLowerCase().includes(texto) || p.plan.toLowerCase().includes(texto))
      : promos;

    return filtradas.map((p) => this.aRespuesta(p));
  }

  async buscarPorId(id: string): Promise<Promocion> {
    const promo = await this.repo.findOne({ where: { id } });
    if (!promo) {
      throw new NotFoundException('No existe una promoción con ese identificador.');
    }
    return promo;
  }

  async ver(id: string) {
    return this.aRespuesta(await this.buscarPorId(id));
  }

  async crear(dto: CrearPromocionDto) {
    this.validarFechas(dto.inicio, dto.fin);
    const promo = await this.repo.save(
      this.repo.create({
        titulo: dto.titulo.trim().replace(/\s+/g, ' '),
        descripcion: dto.descripcion?.trim() || null,
        tipo: dto.tipo,
        plan: dto.plan,
        inicio: dto.inicio,
        fin: dto.fin,
        repetirAnual: dto.repetirAnual ?? false,
        eliminada: false,
      }),
    );
    return this.ver(promo.id);
  }

  async actualizar(id: string, dto: ActualizarPromocionDto) {
    const actual = await this.buscarPorId(id);
    const inicio = dto.inicio ?? actual.inicio;
    const fin = dto.fin ?? actual.fin;
    this.validarFechas(inicio, fin);

    const cambios: Partial<Promocion> = { inicio, fin };
    if (dto.titulo !== undefined) cambios.titulo = dto.titulo.trim().replace(/\s+/g, ' ');
    if (dto.descripcion !== undefined) cambios.descripcion = dto.descripcion.trim() || null;
    if (dto.tipo !== undefined) cambios.tipo = dto.tipo;
    if (dto.plan !== undefined) cambios.plan = dto.plan;
    if (dto.repetirAnual !== undefined) cambios.repetirAnual = dto.repetirAnual;

    await this.repo.update(id, cambios);
    return this.ver(id);
  }

  // Eliminación lógica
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
}