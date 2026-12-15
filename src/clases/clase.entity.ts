import { Column, CreateDateColumn, Entity, ManyToMany, JoinTable, PrimaryGeneratedColumn } from 'typeorm';
import { Socio } from '../socios/socio.entity';

@Entity('clases')
export class Clase {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 40 })
  nombre: string;

  @Column({ length: 60 })
  instructor: string;

  @Column({ length: 60 })
  horario: string;

  @Column({ name: 'cupo_maximo', type: 'int' })
  cupoMaximo: number;

  // Eliminación lógica: la clase no se borra
  @Column({ default: false })
  eliminada: boolean;

  // Socios inscritos en la clase
  @ManyToMany(() => Socio)
  @JoinTable({
    name: 'inscripciones',
    joinColumn: { name: 'clase_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'socio_id', referencedColumnName: 'id' },
  })
  socios: Socio[];

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn: Date;
}