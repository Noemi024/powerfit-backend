import { Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Usuario } from './usuario.entity';

@Entity('recuperaciones')
export class Recuperacion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario;

  // Código de 6 dígitos guardado encriptado, nunca en texto plano
  @Column({ name: 'codigo_hash' })
  codigoHash: string;

  @Column({ name: 'expira_en', type: 'timestamptz' })
  expiraEn: Date;

  @Column({ name: 'intentos', default: 0 })
  intentos: number;

  // Se marca cuando el código ya fue validado y puede cambiar la clave
  @Column({ default: false })
  verificado: boolean;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn: Date;
}