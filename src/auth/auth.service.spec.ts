import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';
import { JwtService } from '@nestjs/jwt';
import { User } from '../user/entities/user.entity';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from '../user/dto/create-user.dto';
import { UnauthorizedException, NotFoundException, ConflictException } from '@nestjs/common';

jest.mock('bcrypt'); 

interface MockUserService extends Partial<UserService> {
  findByEmail: jest.Mock;
  create: jest.Mock;
}

interface MockJwtService extends Partial<JwtService> {
  sign: jest.Mock;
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

describe('AuthService', () => {
  let service: AuthService;
  let userService: MockUserService;
  let jwtService: MockJwtService;
  let mockUser: User;
  let mockUserDto: CreateUserDto;

  beforeEach(async () => {
    mockUser = createFullUserMock(1, 'Test User');
    mockUserDto = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UserService,
          useValue: {
            findByEmail: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userService = module.get<MockUserService>(UserService);
    jwtService = module.get<MockJwtService>(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('should return a user if email and password are valid', async () => {
      userService.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser(mockUser.email, 'password123');

      expect(userService.findByEmail).toHaveBeenCalledWith(mockUser.email);
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', mockUser.password);
      expect(result).toEqual({ ...mockUser, password: undefined });
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      userService.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.validateUser(mockUser.email, 'wrong_password')).rejects.toThrow(UnauthorizedException);
      expect(userService.findByEmail).toHaveBeenCalledWith(mockUser.email);
      expect(bcrypt.compare).toHaveBeenCalledWith('wrong_password', mockUser.password);
    });

    it('should throw UnauthorizedException if user is not found', async () => {
      userService.findByEmail.mockRejectedValue(new NotFoundException());

      await expect(service.validateUser('nonexistent@example.com', 'any_password')).rejects.toThrow(UnauthorizedException);
      expect(userService.findByEmail).toHaveBeenCalledWith('nonexistent@example.com');
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should re-throw other errors from userService.findByEmail', async () => {
      const genericError = new Error('Database connection failed');
      userService.findByEmail.mockRejectedValue(genericError);

      await expect(service.validateUser(mockUser.email, 'password123')).rejects.toThrow(genericError);
    });
  });

  describe('login', () => {
    it('should return an access token for a valid user', async () => {
      const accessToken = 'mockAccessToken';
      const expectedPayload = {
        id: mockUser.id,
        name: mockUser.name,
        email: mockUser.email,
        createdAt: mockUser.createdAt,
        updatedAt: mockUser.updatedAt,
      };
      jwtService.sign.mockReturnValue(accessToken);

      const result = await service.login(mockUser);

      expect(jwtService.sign).toHaveBeenCalledWith(expectedPayload);
      expect(result).toEqual({ accessToken });
    });
  });

  describe('register', () => {
    it('should register a new user and return an access token', async () => {
      const accessToken = 'mockAccessToken';
      const registeredUser = createFullUserMock(2, 'New User');
      
      userService.create.mockResolvedValue(registeredUser);
      jwtService.sign.mockReturnValue(accessToken);

      const result = await service.register(mockUserDto);

      expect(userService.create).toHaveBeenCalledWith(mockUserDto);

      const expectedPayload = {
        id: registeredUser.id,
        name: registeredUser.name,
        email: registeredUser.email,
        createdAt: registeredUser.createdAt,
        updatedAt: registeredUser.updatedAt,
      };
      expect(jwtService.sign).toHaveBeenCalledWith(expectedPayload);
      expect(result).toEqual({ accessToken });
    });

    it('should re-throw exceptions from userService.create', async () => {
        userService.create.mockRejectedValue(new ConflictException('Email exists'));

        await expect(service.register(mockUserDto)).rejects.toThrow(ConflictException);
    });
  });
});