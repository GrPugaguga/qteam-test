import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Article } from './entities/article.entity';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { QueryArticleDto } from './dto/query-article.dto';
import { PublicUserDto } from '../user/dto/public-user.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { RedisService } from '../redis/redis.service';
import * as crypto from 'crypto';
import { OnEvent } from '@nestjs/event-emitter';

@Injectable()
export class ArticleService {
  private readonly ARTICLES_LIST_KEYS_SET = 'articles_lists_keys';
  private readonly CACHE_TTL_SECONDS = 60 * 60 * 24;

  constructor(
    @InjectRepository(Article)
    private readonly articleRepository: Repository<Article>,
    private readonly redisService: RedisService,
  ) {}

  @OnEvent('user.deleted')
  async handleUserDeleted(payload: { articleIds: number[] }) {
    console.log('User deleted event received, invalidating article caches...', payload);
    
    if (payload.articleIds && payload.articleIds.length > 0) {
      const articleKeys = payload.articleIds.map(id => `article:${id}`);
      await this.redisService.del(articleKeys);
    }
    
    await this.invalidateArticlesCache();
  }

  private async invalidateArticlesCache(articleId?: number) {
    if (articleId) {
      await this.redisService.del(`article:${articleId}`);
    }

    const listKeys = await this.redisService.smembers(this.ARTICLES_LIST_KEYS_SET);
    if (listKeys && listKeys.length > 0) {
      await this.redisService.del(listKeys);
      await this.redisService.del(this.ARTICLES_LIST_KEYS_SET);
    }
  }

  async create(createArticleDto: CreateArticleDto, user: PublicUserDto): Promise<Article> {
    const article = this.articleRepository.create({
      ...createArticleDto,
      author: { id: user.id },
    });
    const savedArticle = await this.articleRepository.save(article);
    await this.invalidateArticlesCache();
    return savedArticle;
  }

  async findAll(queryDto: QueryArticleDto): Promise<{ data: Article[], total: number }> {
    const sortedDto = Object.keys(queryDto).sort().reduce((obj, key) => { obj[key] = queryDto[key]; return obj; }, {});
    const hash = crypto.createHash('md5').update(JSON.stringify(sortedDto)).digest('hex');
    const cacheKey = `articles_list:${hash}`;
    
    const cachedData = await this.redisService.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }
    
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
    queryBuilder.orderBy(`article.${sortBy}`, order).skip((page - 1) * limit).take(limit);
    const data = await queryBuilder.getMany();
    
    const result = { data, total };

    await this.redisService.set(cacheKey, JSON.stringify(result), this.CACHE_TTL_SECONDS);
    await this.redisService.sadd(this.ARTICLES_LIST_KEYS_SET, cacheKey);

    return result;
  }

  async findMy(queryDto: PaginationQueryDto, user: PublicUserDto): Promise<{ data: Article[], total: number }> {
    const { page, limit } = queryDto;
    const queryBuilder = this.articleRepository.createQueryBuilder('article');
    queryBuilder.leftJoinAndSelect('article.author', 'author').where('author.id = :userId', { userId: user.id }).orderBy('article.publicationDate', 'DESC').skip((page - 1) * limit).take(limit);
    const total = await queryBuilder.getCount();
    const data = await queryBuilder.getMany();
    return { data, total };
  }

  async findOne(id: number): Promise<Article> {
    const cacheKey = `article:${id}`;
    const cachedArticle = await this.redisService.get(cacheKey);
    if (cachedArticle) {
      return JSON.parse(cachedArticle);
    }

    const article = await this.articleRepository.findOne({
      where: { id },
      relations: ['author'],
    });
    if (!article) {
      throw new NotFoundException(`Article with ID ${id} not found`);
    }

    await this.redisService.set(cacheKey, JSON.stringify(article), this.CACHE_TTL_SECONDS);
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
    const updatedArticle = await this.articleRepository.save(article);
    await this.invalidateArticlesCache(id); 
    return updatedArticle;
  }

  async remove(id: number): Promise<void> {
    const result = await this.articleRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Article with ID ${id} not found`);
    }
    await this.invalidateArticlesCache(id); 
  }
}
