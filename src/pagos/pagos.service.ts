import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pago } from './pago.entity';
import { Socio } from '../socios/socio.entity';
import { PRECIOS } from './precios';
import { RegistrarPagoDto } from './dto/pago.dto';

// La base puede devolver la fecha como texto o como Date; la dejamos siempre como AAAA-MM-DD
const fechaTexto = (f: unknown): string => {
  if (typeof f === 'string') return f.slice(0, 10);
  const d = new Date(f as Date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

@Injectable()
export class PagosService {
  constructor(
    @InjectRepository(Pago)
    private readonly repo: Repository<Pago>,
    @InjectRepository(Socio)
    private readonly socios: Repository<Socio>,
  ) {}

  private aRespuesta(p: Pago) {
    return {
      id: p.id,
      socio: p.socio ? { id: p.socio.id, nombre: p.socio.nombre, ci: p.socio.ci } : null,
      plan: p.plan,
      monto: p.monto,
      metodo: p.metodo,
      fecha: fechaTexto(p.fecha),
      eliminado: p.eliminado,
    };
  }

  async listar({ eliminados, desde, hasta }: { eliminados: boolean; desde?: string; hasta?: string }) {
    const pagos = await this.repo.find({
      where: { eliminado: eliminados },
      relations: { socio: true },
      order: { fecha: 'DESC', creadoEn: 'DESC' },
    });

    return pagos
      .map((p) => this.aRespuesta(p))
      .filter((p) => (!desde || p.fecha >= desde) && (!hasta || p.fecha <= hasta));
  }

  // Totales de los pagos activos, para el resumen del panel
  async resumen() {
    const pagos = await this.repo.find({ where: { eliminado: false } });
    const porPlan: Record<string, number> = {};
    let total = 0;
    for (const p of pagos) {
      porPlan[p.plan] = (porPlan[p.plan] ?? 0) + p.monto;
      total += p.monto;
    }
    return { total, cantidad: pagos.length, porPlan };
  }

  async ver(id: string) {
    const pago = await this.repo.findOne({ where: { id }, relations: { socio: true } });
    if (!pago) {
      throw new NotFoundException('No existe un pago con ese identificador.');
    }
    return this.aRespuesta(pago);
  }

  async registrar(dto: RegistrarPagoDto) {
    const socio = await this.socios.findOne({ where: { id: dto.socioId } });
    if (!socio) {
      throw new NotFoundException('No existe un socio con ese identificador.');
    }
    if (socio.eliminado) {
      throw new BadRequestException('Este socio está eliminado. Restáuralo antes de registrar un pago.');
    }
    if (socio.estado !== 'Activo') {
      throw new BadRequestException('Solo se pueden registrar pagos de socios activos.');
    }

    const fecha = fechaTexto(new Date());

    // El monto lo define el plan, nunca lo escribe el usuario
    const pago = await this.repo.save(
      this.repo.create({
        socio,
        plan: dto.plan,
        monto: PRECIOS[dto.plan],
        metodo: dto.metodo,
        fecha,
        eliminado: false,
      }),
    );
    return this.ver(pago.id);
  }

  // Eliminación lógica
  async eliminar(id: string) {
    await this.ver(id);
    await this.repo.update(id, { eliminado: true });
    return this.ver(id);
  }

  async restaurar(id: string) {
    await this.ver(id);
    await this.repo.update(id, { eliminado: false });
    return this.ver(id);
  }
}