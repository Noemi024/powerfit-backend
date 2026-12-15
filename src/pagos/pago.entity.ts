import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Socio } from '../socios/socio.entity';

@Entity('pagos')
export class Pago {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Socio, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'socio_id' })
  socio: Socio;

  @Column({ type: 'varchar', length: 20 })
  plan: string;

  @Column({ type: 'int' })
  monto: number;

  @Column({ type: 'varchar', length: 40 })
  metodo: string;

  // Fecha del cobro, formato AAAA-MM-DD
  @Column({ type: 'date' })
  fecha: string;

  // Eliminación lógica: el pago no se borra
  @Column({ default: false })
  eliminado: boolean;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn: Date;
}