import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type RolUsuario = 'administrativo' | 'socio';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 30 })
  usuario: string;

  @Column({ unique: true, length: 120 })
  correo: string;

  // Nunca se guarda la contraseña en texto plano, solo su versión encriptada
  @Column({ name: 'clave_hash' })
  claveHash: string;

  @Column({ type: 'enum', enum: ['administrativo', 'socio'] })
  rol: RolUsuario;

  @Column({ default: true })
  activo: boolean;

  @Column({ name: 'intentos_fallidos', default: 0 })
  intentosFallidos: number;

  @Column({ name: 'bloqueado_hasta', type: 'timestamptz', nullable: true })
  bloqueadoHasta: Date | null;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn: Date;
}