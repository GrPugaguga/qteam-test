import { Test, TestingModule } from '@nestjs/testing';
import { ArticleController } from './article.controller';
import { ArticleService } from './article.service';

interface MockArticleService extends Partial<ArticleService> {
  create: jest.Mock;
  findAll: jest.Mock;
  findMy: jest.Mock;
  findOne: jest.Mock;
  update: jest.Mock;
  remove: jest.Mock;
}

describe('ArticleController', () => {
  let controller: ArticleController;
  let articleService: MockArticleService; 
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ArticleController],
      providers: [
        {
          provide: ArticleService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findMy: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ArticleController>(ArticleController);
    articleService = module.get<MockArticleService>(ArticleService); 
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
