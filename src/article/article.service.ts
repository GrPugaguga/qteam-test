import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Article } from './entities/article.entity';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { QueryArticleDto } from './dto/query-article.dto';
import { PublicUserDto } from '../user/dto/public-user.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class ArticleService {
  constructor(
    @InjectRepository(Article)
    private readonly articleRepository: Repository<Article>,
  ) {}

  async create(createArticleDto: CreateArticleDto, user: PublicUserDto): Promise<Article> {
    const article = this.articleRepository.create({
      ...createArticleDto,
      author: { id: user.id },
    });
    return this.articleRepository.save(article);
  }

  async findAll(queryDto: QueryArticleDto): Promise<{ data: Article[], total: number }> {
    const { page, limit, sortBy, order, publishedAfter, publishedBefore, author } = queryDto;
    const queryBuilder = this.articleRepository.createQueryBuilder('article');

    queryBuilder.leftJoinAndSelect('article.author', 'author');
    
    if (author) {
      queryBuilder.where('author.name = :author', { author });
    }
    
    if (publishedAfter) {
      queryBuilder.andWhere('article.publicationDate >= :publishedAfter', { publishedAfter });
    }

    if (publishedBefore) {
      const nextDay = new Date(publishedBefore);
      nextDay.setDate(nextDay.getDate() + 1);
      queryBuilder.andWhere('article.publicationDate < :nextDay', { nextDay });
    }

    const total = await queryBuilder.getCount();

    queryBuilder
      .orderBy(`article.${sortBy}`, order)
      .skip((page - 1) * limit)
      .take(limit);

    const data = await queryBuilder.getMany();
    
    return { data, total };
  }

  async findMy(queryDto: PaginationQueryDto, user: PublicUserDto): Promise<{ data: Article[], total: number }> {
    const { page, limit } = queryDto;
    const queryBuilder = this.articleRepository.createQueryBuilder('article');

    queryBuilder
      .leftJoinAndSelect('article.author', 'author')
      .where('author.id = :userId', { userId: user.id })
      .orderBy('article.publicationDate', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    
    const total = await queryBuilder.getCount();
    const data = await queryBuilder.getMany();

    return { data, total };
  }

  async findOne(id: number): Promise<Article> {
    const article = await this.articleRepository.findOne({
      where: { id },
      relations: ['author'],
    });
    if (!article) {
      throw new NotFoundException(`Article with ID ${id} not found`);
    }
    return article;
  }

  async update(id: number, updateArticleDto: UpdateArticleDto): Promise<Article> {
    const article = await this.findOne(id); 

    Object.keys(updateArticleDto).forEach(key => {
      const value = updateArticleDto[key];
      if (value !== undefined && value !== '') {
        article[key] = value;
      }
    });

    return this.articleRepository.save(article);
  }

  async remove(id: number): Promise<void> {
    const result = await this.articleRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Article with ID ${id} not found`);
    }
  }
}
