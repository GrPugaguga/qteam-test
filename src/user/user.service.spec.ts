import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Article } from '../article/entities/article.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Repository, ObjectLiteral } from 'typeorm'; 
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';

jest.mock('bcrypt');

interface MockRepository<T extends ObjectLiteral> extends Partial<Repository<T>> {
  create: jest.Mock;
  save: jest.Mock;
  findOne: jest.Mock;
  delete: jest.Mock;
  find: jest.Mock;
}

const createFullUserMock = (id: number, name: string): User => ({
  id,
  name,
  email: `${name.toLowerCase()}@example.com`,
  password: 'hashed_password',
  articles: [],
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('UserService', () => {
  let service: UserService;
  let usersRepository: MockRepository<User>;
  let articleRepository: MockRepository<Article>;
  let eventEmitter: { emit: jest.Mock }; 

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(User),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Article),
          useValue: {
            find: jest.fn(),
          },
        },
        {
          provide: EventEmitter2,
          useValue: {
            emit: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    usersRepository = module.get(getRepositoryToken(User));
    articleRepository = module.get(getRepositoryToken(Article));
    eventEmitter = module.get(EventEmitter2); 
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    let createUserDto: CreateUserDto;
    const hashedPassword = 'hashed_password';
    const mockUser = createFullUserMock(1, 'Test User');

    beforeEach(() => {
      createUserDto = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
      };
      (bcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);
    });

    it('should create a new user with a hashed password', async () => {
      usersRepository.create.mockReturnValue(mockUser);
      usersRepository.save.mockResolvedValue(mockUser);

      const result = await service.create(createUserDto);

      expect(bcrypt.hash).toHaveBeenCalledWith(createUserDto.password, 10);
      expect(usersRepository.create).toHaveBeenCalledWith({
        ...createUserDto,
        password: hashedPassword,
      });
      expect(usersRepository.save).toHaveBeenCalledWith(mockUser);
      expect(result).toEqual(mockUser);
    });

    it('should throw a ConflictException if user already exists', async () => {
      const error = { code: '23505' }; 
      usersRepository.save.mockRejectedValue(error);

      await expect(service.create(createUserDto)).rejects.toThrow(ConflictException);
    });

    it('should re-throw other errors', async () => {
        const error = new Error('Something went wrong');
        usersRepository.save.mockRejectedValue(error);

        await expect(service.create(createUserDto)).rejects.toThrow('Something went wrong');
    });
  });

  describe('findById', () => {
    const mockUser = createFullUserMock(1, 'Test User');

    it('should return a user if found by ID', async () => {
      usersRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.findById(1);

      expect(usersRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        select: ['id', 'name', 'email', 'createdAt', 'updatedAt', 'password'],
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException if user not found by ID', async () => {
      usersRepository.findOne.mockResolvedValue(null);

      await expect(service.findById(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByEmail', () => {
    const mockUser = createFullUserMock(1, 'Test User');

    it('should return a user if found by email', async () => {
      usersRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.findByEmail('test@example.com');

      expect(usersRepository.findOne).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
        select: ['id', 'name', 'email', 'createdAt', 'updatedAt', 'password'],
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException if user not found by email', async () => {
      usersRepository.findOne.mockResolvedValue(null);

      await expect(service.findByEmail('nonexistent@example.com')).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should remove a user and emit event', async () => {
      articleRepository.find.mockResolvedValue([{ id: 10 }, { id: 20 }]);
      usersRepository.delete.mockResolvedValue({ affected: 1 });

      await service.remove(1);

      expect(articleRepository.find).toHaveBeenCalledWith({
        where: { author: { id: 1 } },
        select: ['id'],
      });
      expect(usersRepository.delete).toHaveBeenCalledWith(1);
      expect(eventEmitter.emit).toHaveBeenCalledWith('user.deleted', { articleIds: [10, 20] });
    });

    it('should emit event with empty array if no articles found', async () => {
        articleRepository.find.mockResolvedValue([]);
        usersRepository.delete.mockResolvedValue({ affected: 1 });

        await service.remove(1);

        expect(articleRepository.find).toHaveBeenCalledWith({
            where: { author: { id: 1 } },
            select: ['id'],
        });
        expect(usersRepository.delete).toHaveBeenCalledWith(1);
        expect(eventEmitter.emit).toHaveBeenCalledWith('user.deleted', { articleIds: [] });
    });

    it('should throw NotFoundException if user to remove does not exist', async () => {
      usersRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
      expect(eventEmitter.emit).not.toHaveBeenCalled(); 
    });
  });
});
