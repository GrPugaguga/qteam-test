import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller';
import { UserService } from './user.service';

interface MockUserService extends Partial<UserService> {
  remove: jest.Mock; 
}

describe('UserController', () => {
  let controller: UserController;
  let userService: MockUserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        {
          provide: UserService,
          useValue: {
            remove: jest.fn(), 
          },
        },
      ],
    }).compile();

    controller = module.get<UserController>(UserController);
    userService = module.get<MockUserService>(UserService); 
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
