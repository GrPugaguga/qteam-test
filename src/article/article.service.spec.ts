import { Test, TestingModule } from '@nestjs/testing';
import { ArticleService } from './article.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Article } from './entities/article.entity';
import { RedisService } from '../redis/redis.service';
import { Repository, ObjectLiteral } from 'typeorm'; 
import { NotFoundException } from '@nestjs/common';
import { PublicUserDto } from '../user/dto/public-user.dto';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { QueryArticleDto, SortBy, SortOrder } from './dto/query-article.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { User } from '../user/entities/user.entity';

const createFullUserMock = (id: number, name: string): User => ({
  id,
  name,
  email: `${name.toLowerCase()}@example.com`,
  password: 'hashed_password', 
  articles: [],
  createdAt: new Date(),
  updatedAt: new Date(),
});

const createArticleMock = (id: number, title: string, author: User): Article => ({
  id,
  title,
  author,
  description: 'description',
  content: 'content',
  publicationDate: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
  setPublicationDate: jest.fn(),
});

interface MockRepository<T extends ObjectLiteral> extends Partial<Repository<T>> {
  findOne: jest.Mock;
  create: jest.Mock;
  save: jest.Mock;
  delete: jest.Mock;
  createQueryBuilder: jest.Mock;
}

interface MockRedisService extends Partial<RedisService> {
  get: jest.Mock;
  set: jest.Mock;
  del: jest.Mock;
  smembers: jest.Mock;
  sadd: jest.Mock;
}

describe('ArticleService', () => {
  let service: ArticleService;
  let repository: MockRepository<Article>;
  let redisService: MockRedisService;
  let mockUserDto: PublicUserDto;
  let mockFullUser: User;
  
  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getCount: jest.fn(),
    getMany: jest.fn(),
  };

  beforeEach(async () => {
    mockUserDto = {
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockFullUser = createFullUserMock(1, 'Test User');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ArticleService,
        {
          provide: getRepositoryToken(Article),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            delete: jest.fn(),
            createQueryBuilder: jest.fn(() => mockQueryBuilder),
          },
        },
        {
          provide: RedisService,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
            smembers: jest.fn(),
            sadd: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ArticleService>(ArticleService);
    repository = module.get<MockRepository<Article>>(getRepositoryToken(Article));
    redisService = module.get<MockRedisService>(RedisService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should throw a NotFoundException if article is not found', async () => {
      redisService.get.mockResolvedValue(null);
      repository.findOne.mockResolvedValue(null);
      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });

    it('should return from DB if not in cache', async () => {
      const mockArticle = createArticleMock(1, 'Test Article', mockFullUser);
      redisService.get.mockResolvedValue(null);
      repository.findOne.mockResolvedValue(mockArticle);
      const result = await service.findOne(1);
      expect(result).toEqual(mockArticle);
      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 1 }, relations: ['author'] });
      expect(redisService.set).toHaveBeenCalledWith(`article:1`, JSON.stringify(mockArticle), expect.any(Number));
    });

    it('should return from cache if found', async () => {
      const mockArticle = createArticleMock(1, 'Test Article', mockFullUser);
      redisService.get.mockResolvedValue(JSON.stringify(mockArticle));
      const result = await service.findOne(1);
      expect(result).toEqual(JSON.parse(JSON.stringify(mockArticle)));
      expect(redisService.get).toHaveBeenCalledWith('article:1');
      expect(repository.findOne).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    let queryDto: QueryArticleDto;
    beforeEach(() => {
      queryDto = { page: 1, limit: 10, sortBy: SortBy.PUBLICATION_DATE, order: SortOrder.DESC };
    });

    it('should return data from cache', async () => {
      const mockResult = { data: [createArticleMock(1, 'Cached', mockFullUser)], total: 1 };
      redisService.get.mockResolvedValue(JSON.stringify(mockResult));
      const result = await service.findAll(queryDto);
      expect(redisService.get).toHaveBeenCalledWith(expect.stringContaining('articles_list:'));
      expect(repository.createQueryBuilder).not.toHaveBeenCalled();
      expect(result).toEqual(JSON.parse(JSON.stringify(mockResult)));
    });

    it('should return from DB if not in cache', async () => {
      const mockArticles = [createArticleMock(1, 'From DB', mockFullUser)];
      const mockTotal = 1;
      const expectedResult = { data: mockArticles, total: mockTotal };
      redisService.get.mockResolvedValue(null);
      mockQueryBuilder.getCount.mockResolvedValue(mockTotal);
      mockQueryBuilder.getMany.mockResolvedValue(mockArticles);
      const result = await service.findAll(queryDto);
      expect(repository.createQueryBuilder).toHaveBeenCalled();
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(redisService.set).toHaveBeenCalledWith(expect.stringContaining('articles_list:'), JSON.stringify(expectedResult), expect.any(Number));
      expect(redisService.sadd).toHaveBeenCalledWith('articles_lists_keys', expect.stringContaining('articles_list:'));
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findMy', () => {
    it('should return articles for the current user', async () => {
      const queryDto: PaginationQueryDto = { page: 1, limit: 5 };
      const myArticles = [createArticleMock(1, 'My Article', mockFullUser)];
      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockQueryBuilder.getMany.mockResolvedValue(myArticles);
      const result = await service.findMy(queryDto, mockUserDto);
      expect(repository.createQueryBuilder).toHaveBeenCalledWith('article');
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('author.id = :userId', { userId: mockUserDto.id });
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(5);
      expect(result.data).toEqual(myArticles);
      expect(result.total).toBe(1);
    });
  });

  describe('handleUserDeleted', () => {
    it('should invalidate specific article caches and all list caches', async () => {
      const payload = { articleIds: [10, 20] };
      const listKeys = ['articles_list:hash1'];
      redisService.smembers.mockResolvedValue(listKeys);
      redisService.del.mockResolvedValue(null);
      await service.handleUserDeleted(payload);
      expect(redisService.del).toHaveBeenCalledWith(['article:10', 'article:20']);
      expect(redisService.smembers).toHaveBeenCalledWith('articles_lists_keys');
      expect(redisService.del).toHaveBeenCalledWith(listKeys);
      expect(redisService.del).toHaveBeenCalledWith('articles_lists_keys');
    });
  });
  
  describe('create', () => {
    it('should create an article and invalidate cache', async () => {
      const createArticleDto: CreateArticleDto = {
        title: 'New Article',
        description: 'New Description',
        content: 'Content of new article',
        publicationDate: new Date().toISOString(),
      };
      const savedArticle = createArticleMock(1, createArticleDto.title, mockFullUser);
      repository.create.mockReturnValue(savedArticle); 
      repository.save.mockResolvedValue(savedArticle);
      redisService.smembers.mockResolvedValue(['articles_list:some_hash']);
      redisService.del.mockResolvedValue(null);
      const result = await service.create(createArticleDto, mockUserDto);
      expect(repository.create).toHaveBeenCalledWith({ ...createArticleDto, author: { id: mockUserDto.id } });
      expect(repository.save).toHaveBeenCalledWith(savedArticle);
      expect(redisService.smembers).toHaveBeenCalledWith('articles_lists_keys');
      expect(redisService.del).toHaveBeenCalledWith(['articles_list:some_hash']);
      expect(redisService.del).toHaveBeenCalledWith('articles_lists_keys');
      expect(result).toEqual(savedArticle);
    });
  });
  
  describe('update', () => {
    let mockArticle: Article;
    let updateArticleDto: UpdateArticleDto;
    beforeEach(() => {
      mockArticle = createArticleMock(1, 'Old Title', mockFullUser);
      updateArticleDto = { title: 'Updated Title' };
      jest.spyOn(service, 'findOne').mockResolvedValue(mockArticle);
      redisService.smembers.mockResolvedValue(['articles_list:some_hash']);
      redisService.del.mockResolvedValue(null);
    });

    it('should update an article and invalidate cache', async () => {
      const updatedData = { ...mockArticle, ...updateArticleDto };
      repository.save.mockResolvedValue(updatedData);
      const result = await service.update(1, updateArticleDto);
      expect(service.findOne).toHaveBeenCalledWith(1);
      expect(repository.save).toHaveBeenCalledWith(expect.objectContaining(updatedData));
      expect(redisService.del).toHaveBeenCalledWith('article:1');
      expect(redisService.del).toHaveBeenCalledWith(['articles_list:some_hash']);
      expect(redisService.del).toHaveBeenCalledWith('articles_lists_keys');
      expect(result).toEqual(updatedData);
    });

    it('should throw NotFoundException if article to update does not exist', async () => {
      jest.spyOn(service, 'findOne').mockRejectedValue(new NotFoundException());
      await expect(service.update(999, updateArticleDto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    beforeEach(() => {
      redisService.smembers.mockResolvedValue(['articles_list:some_hash']);
      redisService.del.mockResolvedValue(null);
    });

    it('should remove an article and invalidate cache', async () => {
      repository.delete.mockResolvedValue({ affected: 1 });
      await service.remove(1);
      expect(repository.delete).toHaveBeenCalledWith(1);
      expect(redisService.del).toHaveBeenCalledWith('article:1');
      expect(redisService.del).toHaveBeenCalledWith(['articles_list:some_hash']);
      expect(redisService.del).toHaveBeenCalledWith('articles_lists_keys');
    });

    it('should throw NotFoundException if article to remove does not exist', async () => {
      repository.delete.mockResolvedValue({ affected: 0 });
      await expect(service.remove(1)).rejects.toThrow(NotFoundException);
    });
  });
});
