import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Recuperacion } from '../../usuarios/recuperacion.entity';
import { Usuario } from '../../usuarios/usuario.entity';
import { UsuariosService } from '../../usuarios/usuarios.service';

const MINUTOS_VALIDEZ = 10;
const MAX_INTENTOS = 3;

// Código aleatorio de 6 dígitos
const generarCodigo = () => String(Math.floor(100000 + Math.random() * 900000));

@Injectable()
export class RecuperacionService {
  constructor(
    @InjectRepository(Recuperacion)
    private readonly repo: Repository<Recuperacion>,
    private readonly usuariosService: UsuariosService,
  ) {}

  // Paso 1: genera el código. En producción se enviaría por correo.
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
      this.repo.create({ usuario: cuenta, codigoHash, expiraEn, intentos: 0, verificado: false }),
    );

    // Solo para la prueba: en producción el código llega al correo y no se devuelve
    return { mensaje, codigoDePrueba: codigo, expiraEnMinutos: MINUTOS_VALIDEZ };
  }

  private async obtenerSolicitud(usuario: Usuario): Promise<Recuperacion> {
    const solicitud = await this.repo.findOne({ where: { usuario: { id: usuario.id } }, relations: { usuario: true } });
    if (!solicitud) {
      throw new NotFoundException('No hay una solicitud de recuperación activa. Pide un código nuevo.');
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