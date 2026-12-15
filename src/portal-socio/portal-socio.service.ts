import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Clase } from '../clases/clase.entity';
import { Socio } from '../socios/socio.entity';
import { Usuario } from '../usuarios/usuario.entity';

// Días: 0 = domingo, 1 = lunes ... 6 = sábado
const DIAS_ABREV = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DIAS_NOMBRE_A_NUM: Record<string, number> = {
  Dom: 0, Lun: 1, Mar: 2, Mié: 3, Mie: 3, Jue: 4, Vie: 5, Sáb: 6, Sab: 6,
};

// Convierte "Lun - Mié - Vie | 07:00" en { dias: [1,3,5], inicio: 420, duracion: 60 }
const leerHorario = (horario: string, duracion = 60) => {
  const [diasTxt, horaTxt] = horario.split('|').map((s) => s.trim());
  const dias = diasTxt
    .split(/\s*-\s*/)
    .map((d) => DIAS_NOMBRE_A_NUM[d.trim()])
    .filter((d): d is number => d !== undefined);
  const [h, m] = horaTxt.split(':').map(Number);
  return { dias, inicio: h * 60 + m, duracion };
};

const hayChoque = (a: ReturnType<typeof leerHorario>, b: ReturnType<typeof leerHorario>) => {
  const comparten = a.dias.some((d) => b.dias.includes(d));
  return comparten && a.inicio < b.inicio + b.duracion && b.inicio < a.inicio + a.duracion;
};

// Próxima fecha y hora en que se dicta la clase
const proximaSesion = (horario: string): Date => {
  const { dias, inicio } = leerHorario(horario);
  const ahora = new Date();
  for (let i = 0; i < 8; i++) {
    const fecha = new Date(ahora);
    fecha.setDate(ahora.getDate() + i);
    fecha.setHours(Math.floor(inicio / 60), inicio % 60, 0, 0);
    if (dias.includes(fecha.getDay()) && fecha.getTime() > ahora.getTime()) return fecha;
  }
  return ahora;
};

@Injectable()
export class PortalSocioService {
  constructor(
    @InjectRepository(Socio) private readonly socios: Repository<Socio>,
    @InjectRepository(Clase) private readonly clases: Repository<Clase>,
  ) {}

  private async socioDeUsuario(usuario: Usuario): Promise<Socio> {
    const socio = await this.socios.findOne({ where: { usuario: { id: usuario.id } }, relations: { usuario: true } });
    if (!socio) throw new NotFoundException('Tu cuenta no está asociada a un socio.');
    return socio;
  }

  // Membresía del socio. Por ahora la membresía es el plan registrado en su ficha.
  async miMembresia(usuario: Usuario) {
    const socio = await this.socioDeUsuario(usuario);
    return {
      plan: socio.plan,
      estado: socio.estado,
      eliminado: socio.eliminado,
      vigente: socio.estado === 'Activo' && !socio.eliminado,
    };
  }

  // Clases activas con sus cupos, y si el socio ya está inscrito
  async clasesDisponibles(usuario: Usuario) {
    const socio = await this.socioDeUsuario(usuario);
    const clases = await this.clases.find({ where: { eliminada: false }, relations: { socios: true }, order: { nombre: 'ASC' } });
    return clases.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      instructor: c.instructor,
      horario: c.horario,
      cupoMaximo: c.cupoMaximo,
      libres: c.cupoMaximo - c.socios.length,
      inscrito: c.socios.some((s) => s.id === socio.id),
    }));
  }

  // Clases en las que está inscrito el socio, con su próxima sesión
  async misClases(usuario: Usuario) {
    const socio = await this.socioDeUsuario(usuario);
    const clases = await this.clases.find({ where: { eliminada: false }, relations: { socios: true } });
    return clases
      .filter((c) => c.socios.some((s) => s.id === socio.id))
      .map((c) => ({
        id: c.id,
        nombre: c.nombre,
        horario: c.horario,
        proximaSesion: proximaSesion(c.horario),
      }));
  }

  // Inscripción: valida membresía, cupo, duplicados y choques de horario
  async inscribirse(usuario: Usuario, claseId: string) {
    const socio = await this.socioDeUsuario(usuario);
    if (socio.estado !== 'Activo' || socio.eliminado) {
      throw new BadRequestException('Tu membresía no está vigente. Renuévala para inscribirte.');
    }

    const clase = await this.clases.findOne({ where: { id: claseId }, relations: { socios: true } });
    if (!clase || clase.eliminada) throw new NotFoundException('La clase no está disponible.');
    if (clase.socios.some((s) => s.id === socio.id)) throw new ConflictException('Ya estás inscrito en esta clase.');
    if (clase.socios.length >= clase.cupoMaximo) throw new BadRequestException('La clase no tiene cupos libres.');

    // Revisa si la nueva clase choca con alguna en la que ya está inscrito
    const otras = await this.clases.find({ where: { eliminada: false }, relations: { socios: true } });
    const nueva = leerHorario(clase.horario);
    const choca = otras.find(
      (o) => o.id !== clase.id && o.socios.some((s) => s.id === socio.id) && hayChoque(nueva, leerHorario(o.horario)),
    );
    if (choca) {
      throw new BadRequestException(
        `Esta clase choca con ${choca.nombre} (${choca.horario}). Cancela una de las dos para inscribirte.`,
      );
    }

    clase.socios.push(socio);
    await this.clases.save(clase);
    return { mensaje: `Te inscribiste en ${clase.nombre}.` };
  }

  // Cancelación: solo con 24 horas o más de anticipación
  async cancelar(usuario: Usuario, claseId: string) {
    const socio = await this.socioDeUsuario(usuario);
    const clase = await this.clases.findOne({ where: { id: claseId }, relations: { socios: true } });
    if (!clase) throw new NotFoundException('La clase no existe.');
    if (!clase.socios.some((s) => s.id === socio.id)) {
      throw new BadRequestException('No estás inscrito en esta clase.');
    }

    const horas = (proximaSesion(clase.horario).getTime() - Date.now()) / 3600000;
    if (horas < 24) {
      throw new BadRequestException(
        `Solo puedes cancelar con 24 horas de anticipación. Tu próxima sesión es el ${proximaSesion(clase.horario).toLocaleString('es-BO')}.`,
      );
    }

    clase.socios = clase.socios.filter((s) => s.id !== socio.id);
    await this.clases.save(clase);
    return { mensaje: `Cancelaste tu inscripción en ${clase.nombre}.` };
  }
}