import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('promociones')
export class Promocion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80 })
  titulo: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  descripcion: string | null;

  @Column({ type: 'varchar', length: 40 })
  tipo: string;

  @Column({ type: 'varchar', length: 20 })
  plan: string;

  // Formato AAAA-MM-DD
  @Column({ type: 'date' })
  inicio: string;

  @Column({ type: 'date' })
  fin: string;

  // Si es true, la promoción se repite cada año en las mismas fechas
  @Column({ name: 'repetir_anual', default: false })
  repetirAnual: boolean;

  // Eliminación lógica
  @Column({ default: false })
  eliminada: boolean;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn: Date;
}