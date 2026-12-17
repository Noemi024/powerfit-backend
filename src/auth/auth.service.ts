import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as nodemailer from 'nodemailer';
import { UsuariosService } from '../usuarios/usuarios.service';
import { SociosService } from '../socios/socios.service';
import { LogAccesosService } from '../log-accesos/log-accesos.service';
import { RegistroDto } from './dto/registro.dto';
import { UsuarioToken } from './guards/jwt-auth.guard';
import { IntentosIpService } from './intentos-ip.service';

const MAX_INTENTOS = 3;
const MINUTOS_BLOQUEO = 1;
const MINUTOS_EXPIRACION_CODIGO = 10;

interface CodigoVerificacion {
  codigo: string;
  expiraEn: number;
}

@Injectable()
export class AuthService {
  // Almacén temporal: clave = correo normalizado
  private readonly codigosVerificacion = new Map<string, CodigoVerificacion>();
  private readonly transporter: nodemailer.Transporter;

  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly sociosService: SociosService,
    private readonly jwtService: JwtService,
    private readonly logService: LogAccesosService,
    private readonly intentosIp: IntentosIpService,
  ) {
    // Configura el transporte SMTP desde variables de entorno (.env)
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST || 'smtp.gmail.com',
      port: Number(process.env.MAIL_PORT || 587),
      secure: process.env.MAIL_SECURE === 'true', // true para puerto 465, false para 587
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });
  }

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

  // Genera un código de 6 dígitos y lo envía al correo si la cuenta existe
  async solicitarCodigoVerificacion(correoEntrada: string) {
    const correo = correoEntrada?.trim().toLowerCase();
    const respuestaGenerica = {
      mensaje: 'Si la cuenta existe, se generó un código de verificación.',
    };

    if (!correo) {
      return respuestaGenerica;
    }

    const cuenta = await this.usuariosService.buscarPorCorreo(correo);
    if (!cuenta || !cuenta.activo) {
      // Mantiene el mensaje genérico para no revelar si el correo existe
      return respuestaGenerica;
    }

    const codigo = Math.floor(100000 + Math.random() * 900000).toString();
    const expiraEn = Date.now() + MINUTOS_EXPIRACION_CODIGO * 60 * 1000;

    this.codigosVerificacion.set(correo, { codigo, expiraEn });

    try {
      await this.transporter.sendMail({
        from: process.env.MAIL_FROM || `"Soporte" <${process.env.MAIL_USER}>`,
        to: correo,
        subject: 'Código de verificación de identidad',
        text: `Tu código de verificación es: ${codigo}. Vence en ${MINUTOS_EXPIRACION_CODIGO} minutos.`,
        html: `
          <div style="font-family: Arial, sans-serif; line-height: 1.5;">
            <h2>Verifica tu identidad</h2>
            <p>Usa el siguiente código de 6 dígitos:</p>
            <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${codigo}</p>
            <p>Este código vence en <strong>${MINUTOS_EXPIRACION_CODIGO} minutos</strong>.</p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Error al enviar correo de verificación:', error);
      throw new InternalServerErrorException(
        'No se pudo enviar el correo de verificación. Revisa la configuración SMTP.',
      );
    }

    return respuestaGenerica;
  }

  // Verifica que el código de 6 dígitos coincida y no haya expirado
  async verificarCodigo(correoEntrada: string, codigoIngresado: string) {
    const correo = correoEntrada?.trim().toLowerCase();
    const codigoLimpio = codigoIngresado?.trim();

    if (!correo || !codigoLimpio) {
      throw new BadRequestException('Debes ingresar el correo y el código de 6 dígitos.');
    }

    const registroCodigo = this.codigosVerificacion.get(correo);
    if (!registroCodigo) {
      throw new BadRequestException('No hay un código activo para este correo.');
    }

    if (Date.now() > registroCodigo.expiraEn) {
      this.codigosVerificacion.delete(correo);
      throw new BadRequestException('El código ha expirado. Solicita uno nuevo.');
    }

    if (registroCodigo.codigo !== codigoLimpio) {
      throw new BadRequestException('El código ingresado no es válido.');
    }

    this.codigosVerificacion.delete(correo);

    return {
      verificado: true,
      mensaje: 'Identidad verificada correctamente.',
    };
  }
}