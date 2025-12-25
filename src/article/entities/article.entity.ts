import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, BeforeInsert } from 'typeorm';
import { User } from '../../user/entities/user.entity';

@Entity({ name: 'articles' })
export class Article {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column('text')
  description: string;

  @Column('text')
  content: string;

  @Column({ type: 'timestamp with time zone' })
  publicationDate: Date;

  @ManyToOne(() => User, (user) => user.articles, { onDelete: 'CASCADE', nullable: false })
  author: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @BeforeInsert()
  setPublicationDate() {
    if (!this.publicationDate) {
      this.publicationDate = new Date();
    }
  }
}