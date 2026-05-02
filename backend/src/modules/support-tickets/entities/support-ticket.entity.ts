import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

/**
 * Support Ticket Entity
 */
@Entity({ name: 'support_tickets' })
export class SupportTicket {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'brand', length: 32, default: 'vunven' })
  brand: string;

  @Column({ name: 'source_app', length: 32, default: 'vunven' })
  sourceApp: string;

  @Column({ name: 'ticket_number', length: 20, unique: true })
  ticketNumber: string;

  @Column({ name: 'subject', length: 200 })
  subject: string;

  @Column({ name: 'category', length: 50, default: 'general' })
  category: string;

  @Column({ name: 'priority', length: 20, default: 'normal' })
  priority: string;

  @Column({ name: 'status', length: 20, default: 'open' })
  status: string;

  @Column({ name: 'related_type', length: 50, nullable: true })
  relatedType: string | null;

  @Column({ name: 'related_id', nullable: true })
  relatedId: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'closed_at', type: 'timestamp', nullable: true })
  closedAt: Date | null;

  @Column({ name: 'assigned_to', nullable: true })
  assignedTo: number | null;

  @Column({ name: 'attachments', type: 'jsonb', nullable: true, default: '[]' })
  attachments: string[];

  @OneToMany(() => SupportTicketReply, (reply) => reply.ticket, {
    cascade: true,
  })
  replies: SupportTicketReply[];
}

/**
 * Support Ticket Reply Entity
 */
@Entity({ name: 'support_ticket_replies' })
export class SupportTicketReply {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'ticket_id' })
  ticketId: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'message', type: 'text' })
  message: string;

  @Column({ name: 'is_staff', default: false })
  isStaff: boolean;

  @Column({ name: 'is_internal_note', default: false })
  isInternalNote: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'attachments', type: 'jsonb', nullable: true, default: '[]' })
  attachments: string[];

  @ManyToOne(() => SupportTicket, (ticket) => ticket.replies, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ticket_id' })
  ticket: SupportTicket;
}
