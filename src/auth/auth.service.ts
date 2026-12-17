import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsuariosService } from '../usuarios/usuarios.service';
import { SociosService } from '../socios/socios.service';
import { LogAccesosService } from '../log-accesos/log-accesos.service';
import { RegistroDto } from './dto/registro.dto';
import { UsuarioToken } from './guards/jwt-auth.guard';
import { IntentosIpService } from './intentos-ip.service';

const MAX_INTENTOS = 3;
const MINUTOS_BLOQUEO = 1;

@Injectable()
export class AuthService {
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly sociosService: SociosService,
    private readonly jwtService: JwtService,
    private readonly logService: LogAccesosService,
    private readonly intentosIp: IntentosIpService,
  ) {}

  async registro(dto: RegistroDto) {
    const usuario = dto.usuario.trim().toLowerCase();
    const correo = dto.correo.trim().toLowerCase();
    const nombre = dto.nombre.trim().replace(/\s+/g, ' ');
    // Normaliza la C.I. a formato "8452190 LP"
    const ci = dto.ci.trim().toUpperCase().replace(/^(\d+)\s*([A-Z]{2})$/, '$1 $2');
    const telefono = dto.telefono?.trim() || null;

    if (await this.usuariosService.buscarPorUsuario(usuario)) {
      throw new ConflictException('Ese nombre de usuario ya está en uso.');
    }
    if (await this.usuariosService.buscarPorCorreo(correo)) {
      throw new ConflictException('Ese correo ya está registrado.');
    }
    if (await this.sociosService.buscarPorCI(ci)) {
      throw new ConflictException('Ya existe un socio con esa C.I.');
    }

    // La contraseña se guarda solo encriptada
    const claveHash = await bcrypt.hash(dto.clave, 10);

    const cuenta = await this.usuariosService.crear({
      usuario,
      correo,
      claveHash,
      rol: 'socio',
    });

    const socio = await this.sociosService.crear({
      nombre,
      ci,
      telefono,
      usuario: cuenta,
    });

    return {
      mensaje: 'Socio registrado correctamente.',
      socio: {
        id: socio.id,
        nombre: socio.nombre,
        ci: socio.ci,
        plan: socio.plan,
        estado: socio.estado,
        usuario: cuenta.usuario,
      },
    };
  }

  async login(usuario: string, clave: string, contexto: { ip: string; navegador: string }) {
    // Primero se revisa si la conexión está bloqueada por demasiados fallos
    const bloqueoIp = this.intentosIp.minutosBloqueada(contexto.ip);
    if (bloqueoIp > 0) {
      throw new BadRequestException(
        `Demasiados intentos desde esta conexión. Intenta de nuevo en ${bloqueoIp} minuto(s).`,
      );
    }

    const cuenta = await this.usuariosService.buscarPorUsuario(usuario);

    // Respuesta genérica: no revela si el usuario existe o no
    const mensajeError = 'Usuario o contraseña incorrectos.';

    if (!cuenta || !cuenta.activo) {
      this.intentosIp.registrarFallo(contexto.ip);
      throw new UnauthorizedException(mensajeError);
    }

    // Bloqueo activo de la cuenta: se revisa antes de comparar la contraseña
    if (cuenta.bloqueadoHasta && cuenta.bloqueadoHasta.getTime() > Date.now()) {
      const minutos = Math.ceil((cuenta.bloqueadoHasta.getTime() - Date.now()) / 60000);
      throw new BadRequestException(`Cuenta bloqueada. Intenta de nuevo en ${minutos} minuto(s).`);
    }

    const coincide = await bcrypt.compare(clave, cuenta.claveHash);

    if (!coincide) {
      this.intentosIp.registrarFallo(contexto.ip);
      const intentos = cuenta.intentosFallidos + 1;
      const bloquear = intentos >= MAX_INTENTOS;
      await this.usuariosService.actualizarIntentos(cuenta.id, {
        intentosFallidos: bloquear ? 0 : intentos,
        bloqueadoHasta: bloquear ? new Date(Date.now() + MINUTOS_BLOQUEO * 60000) : null,
      });
      if (bloquear) {
        throw new BadRequestException(
          `Demasiados intentos fallidos. Cuenta bloqueada por ${MINUTOS_BLOQUEO} minutos.`,
        );
      }
      throw new UnauthorizedException(`${mensajeError} Intento ${intentos} de ${MAX_INTENTOS}.`);
    }

    // Contraseña correcta: se limpian los intentos de la cuenta y de la conexión
    this.intentosIp.limpiar(contexto.ip);
    await this.usuariosService.actualizarIntentos(cuenta.id, {
      intentosFallidos: 0,
      bloqueadoHasta: null,
    });

    const token = await this.jwtService.signAsync({
      sub: cuenta.id,
      usuario: cuenta.usuario,
      rol: cuenta.rol,
    });

    // Se registra el ingreso con la IP y el navegador reales de la petición
    await this.logService.registrar({
      usuario: cuenta.usuario,
      rol: cuenta.rol,
      evento: 'Ingreso',
      ip: contexto.ip,
      navegador: contexto.navegador,
    });

    return {
      token,
      usuario: cuenta.usuario,
      rol: cuenta.rol,
    };
  }

  // Registra la salida del usuario que tiene el token
  async logout(usuario: UsuarioToken, contexto: { ip: string; navegador: string }) {
    await this.logService.registrar({
      usuario: usuario.usuario,
      rol: usuario.rol,
      evento: 'Salida',
      ip: contexto.ip,
      navegador: contexto.navegador,
    });
    return { mensaje: 'Sesión cerrada. Salida registrada.' };
  }
}