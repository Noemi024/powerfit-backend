import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as nodemailer from 'nodemailer';
import { Recuperacion } from '../../usuarios/recuperacion.entity';
import { Usuario } from '../../usuarios/usuario.entity';
import { UsuariosService } from '../../usuarios/usuarios.service';

const MINUTOS_VALIDEZ = 10;
const MAX_INTENTOS = 3;

// Código aleatorio de 6 dígitos
const generarCodigo = () => String(Math.floor(100000 + Math.random() * 900000));

@Injectable()
export class RecuperacionService {
  private readonly transporter: nodemailer.Transporter;

  constructor(
    @InjectRepository(Recuperacion)
    private readonly repo: Repository<Recuperacion>,
    private readonly usuariosService: UsuariosService,
    private readonly config: ConfigService,
  ) {
    // Los datos del correo se leen con ConfigService (desde .env en tu PC y desde Environment en Render)
    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('MAIL_HOST') ?? 'smtp.gmail.com',
      port: Number(this.config.get('MAIL_PORT') ?? 587),
      secure: this.config.get<string>('MAIL_SECURE') === 'true',
      auth: {
        user: this.config.get<string>('MAIL_USER'),
        pass: this.config.get<string>('MAIL_PASS'),
      },
    });
  }

  // Paso 1: genera el código, lo guarda encriptado y lo envía por correo
  async solicitar(identificador: string) {
    const texto = identificador.trim().toLowerCase();
    const cuenta =
      (await this.usuariosService.buscarPorUsuario(texto)) ??
      (await this.usuariosService.buscarPorCorreo(texto));

    // Respuesta genérica: no revela si la cuenta existe
    const mensaje = 'Si la cuenta existe, se generó un código de verificación.';
    if (!cuenta || !cuenta.activo) {
      return { mensaje };
    }

    const codigo = generarCodigo();
    const codigoHash = await bcrypt.hash(codigo, 10);
    const expiraEn = new Date(Date.now() + MINUTOS_VALIDEZ * 60000);

    // Reemplaza cualquier código anterior de la misma cuenta
    await this.repo.delete({ usuario: { id: cuenta.id } });
    await this.repo.save(
      this.repo.create({
        usuario: cuenta,
        codigoHash,
        expiraEn,
        intentos: 0,
        verificado: false,
      }),
    );

    try {
      await this.transporter.sendMail({
        from:
          this.config.get<string>('MAIL_FROM') ??
          `"PowerFit Soporte" <${this.config.get<string>('MAIL_USER')}>`,
        to: cuenta.correo,
        subject: 'Código de verificación - PowerFit',
        text: `Tu código de verificación es: ${codigo}. Vence en ${MINUTOS_VALIDEZ} minutos.`,
        html: `
          <div style="font-family: Arial, sans-serif; line-height: 1.5;">
            <h2>Verifica tu identidad</h2>
            <p>Usa el siguiente código de 6 dígitos para recuperar tu cuenta:</p>
            <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${codigo}</p>
            <p>Este código vence en <strong>${MINUTOS_VALIDEZ} minutos</strong>.</p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Error al enviar correo de recuperación:', error);
      await this.repo.delete({ usuario: { id: cuenta.id } });
      throw new InternalServerErrorException(
        'No se pudo enviar el correo de verificación. Revisa la configuración SMTP.',
      );
    }

    return { mensaje, expiraEnMinutos: MINUTOS_VALIDEZ };
  }

  private async obtenerSolicitud(usuario: Usuario): Promise<Recuperacion> {
    const solicitud = await this.repo.findOne({
      where: { usuario: { id: usuario.id } },
      relations: { usuario: true },
    });
    if (!solicitud) {
      throw new NotFoundException(
        'No hay una solicitud de recuperación activa. Pide un código nuevo.',
      );
    }
    if (solicitud.expiraEn.getTime() < Date.now()) {
      await this.repo.delete(solicitud.id);
      throw new BadRequestException('El código venció. Pide uno nuevo.');
    }
    return solicitud;
  }

  // Paso 2: verifica el código
  async verificar(identificador: string, codigo: string) {
    const cuenta = await this.buscarCuenta(identificador);
    const solicitud = await this.obtenerSolicitud(cuenta);

    if (solicitud.intentos >= MAX_INTENTOS) {
      await this.repo.delete(solicitud.id);
      throw new BadRequestException('Demasiados intentos fallidos. Pide un código nuevo.');
    }

    const coincide = await bcrypt.compare(codigo, solicitud.codigoHash);
    if (!coincide) {
      solicitud.intentos += 1;
      await this.repo.save(solicitud);
      const restantes = MAX_INTENTOS - solicitud.intentos;
      throw new BadRequestException(
        restantes > 0
          ? `El código no es correcto. Te quedan ${restantes} intento(s).`
          : 'Demasiados intentos fallidos. Pide un código nuevo.',
      );
    }

    solicitud.verificado = true;
    await this.repo.save(solicitud);
    return { mensaje: 'Código correcto. Ya puedes crear una nueva contraseña.' };
  }

  // Paso 3: cambia la contraseña
  async cambiar(identificador: string, nuevaClave: string) {
    const cuenta = await this.buscarCuenta(identificador);
    const solicitud = await this.obtenerSolicitud(cuenta);

    if (!solicitud.verificado) {
      throw new BadRequestException('Primero verifica el código.');
    }

    const claveAnterior = await bcrypt.compare(nuevaClave, cuenta.claveHash);
    if (claveAnterior) {
      throw new BadRequestException('La nueva contraseña debe ser distinta a la anterior.');
    }

    // La contraseña se guarda encriptada y la solicitud se borra
    const claveHash = await bcrypt.hash(nuevaClave, 10);
    await this.usuariosService.actualizarClave(cuenta.id, claveHash);
    await this.repo.delete(solicitud.id);

    return { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }

  private async buscarCuenta(identificador: string): Promise<Usuario> {
    const texto = identificador.trim().toLowerCase();
    const cuenta =
      (await this.usuariosService.buscarPorUsuario(texto)) ??
      (await this.usuariosService.buscarPorCorreo(texto));
    if (!cuenta) {
      throw new NotFoundException('No existe una cuenta con ese usuario o correo.');
    }
    return cuenta;
  }
}