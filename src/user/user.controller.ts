import { Controller, Get, Delete, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PublicUserDto } from './dto/public-user.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';


@Controller('user') 
@ApiBearerAuth()
@ApiTags('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  getProfile(@CurrentUser() user: PublicUserDto): PublicUserDto {
    return user;
  }

  @Delete() 
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteSelf(@CurrentUser() user: PublicUserDto): Promise<void> {
    await this.userService.remove(user.id);
  }
}
