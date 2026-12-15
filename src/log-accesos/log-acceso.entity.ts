import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type EventoAcceso = 'Ingreso' | 'Salida';

@Entity('log_accesos')
export class LogAcceso {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 30 })
  usuario: string;

  @Column({ length: 20 })
  rol: string;

  @Column({ type: 'enum', enum: ['Ingreso', 'Salida'] })
  evento: EventoAcceso;

  // IP tomada del servidor, no del navegador
  @Column({ length: 45 })
  ip: string;

  @Column({ length: 120 })
  navegador: string;

  @CreateDateColumn({ name: 'fecha_hora' })
  fechaHora: Date;
}