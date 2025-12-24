import { IsString, IsEmail, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ example: 'username', description: 'The name of the user' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'username@example.com', description: 'The email of the user' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'password123', description: 'The password for the user (min 6 characters)' })
  @IsString()
  @MinLength(6)
  password: string;
}