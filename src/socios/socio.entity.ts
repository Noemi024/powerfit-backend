import { Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Usuario } from '../usuarios/usuario.entity';

@Entity('socios')
export class Socio {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 60 })
  nombre: string;

  @Column({ length: 15, unique: true })
  ci: string;

 @Column({ type: 'varchar', length: 8, nullable: true })
 telefono: string | null;

  @Column({ length: 20, default: 'Mensual' })
  plan: string;

  @Column({ type: 'enum', enum: ['Activo', 'Inactivo'], default: 'Activo' })
  estado: 'Activo' | 'Inactivo';

  // Eliminación lógica: el registro no se borra
  @Column({ default: false })
  eliminado: boolean;

  // Cada socio tiene una cuenta de acceso
  @OneToOne(() => Usuario, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario | null;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn: Date;
}