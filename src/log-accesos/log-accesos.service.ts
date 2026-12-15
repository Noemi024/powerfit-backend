import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { EventoAcceso, LogAcceso } from './log-acceso.entity';

@Injectable()
export class LogAccesosService {
  constructor(
    @InjectRepository(LogAcceso)
    private readonly repo: Repository<LogAcceso>,
  ) {}

  // Guarda un ingreso o una salida. Lo llama el módulo de autenticación.
  registrar(datos: { usuario: string; rol: string; evento: EventoAcceso; ip: string; navegador: string }) {
    return this.repo.save(this.repo.create(datos));
  }

  // Lista los registros, con filtro opcional de fechas y evento
  async listar({ desde, hasta, evento }: { desde?: string; hasta?: string; evento?: EventoAcceso }) {
    const where: Record<string, unknown> = {};

    if (desde && hasta) {
      where.fechaHora = Between(new Date(`${desde}T00:00:00`), new Date(`${hasta}T23:59:59`));
    } else if (desde) {
      where.fechaHora = Between(new Date(`${desde}T00:00:00`), new Date('2100-01-01T00:00:00'));
    } else if (hasta) {
      where.fechaHora = Between(new Date('2000-01-01T00:00:00'), new Date(`${hasta}T23:59:59`));
    }

    if (evento) where.evento = evento;

    return this.repo.find({ where, order: { fechaHora: 'DESC' }, take: 500 });
  }
}