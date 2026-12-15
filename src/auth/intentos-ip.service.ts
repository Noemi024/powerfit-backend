import { Injectable } from '@nestjs/common';

const MAX_INTENTOS_IP = 10;
const VENTANA_MINUTOS = 15;
const BLOQUEO_IP_MINUTOS = 15;

interface RegistroIp {
  fallos: number;
  primerFallo: number;
  bloqueadaHasta: number;
}

// Guarda los intentos fallidos por dirección IP. Se reinicia al reiniciar el servidor.
@Injectable()
export class IntentosIpService {
  private readonly registros = new Map<string, RegistroIp>();

  // Devuelve los minutos que faltan si la IP está bloqueada, o 0 si puede intentar
  minutosBloqueada(ip: string): number {
    const registro = this.registros.get(ip);
    if (!registro || registro.bloqueadaHasta <= Date.now()) return 0;
    return Math.ceil((registro.bloqueadaHasta - Date.now()) / 60000);
  }

  // Registra un fallo y bloquea la IP si supera el límite dentro de la ventana
  registrarFallo(ip: string) {
    const ahora = Date.now();
    const registro = this.registros.get(ip);
    const ventanaVencida = !registro || ahora - registro.primerFallo > VENTANA_MINUTOS * 60000;

    if (ventanaVencida) {
      this.registros.set(ip, { fallos: 1, primerFallo: ahora, bloqueadaHasta: 0 });
      return;
    }

    registro.fallos += 1;
    if (registro.fallos >= MAX_INTENTOS_IP) {
      registro.bloqueadaHasta = ahora + BLOQUEO_IP_MINUTOS * 60000;
      registro.fallos = 0;
    }
  }

  // Un ingreso correcto limpia los fallos de esa IP
  limpiar(ip: string) {
    this.registros.delete(ip);
  }
}