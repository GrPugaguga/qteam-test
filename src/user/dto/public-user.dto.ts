import { ApiProperty } from '@nestjs/swagger';

export class PublicUserDto {
  @ApiProperty({ example: 1, description: 'The unique identifier of the user' })
  id: number;

  @ApiProperty({ example: 'username', description: 'The name of the user' })
  name: string;

  @ApiProperty({ example: 'username@example.com', description: 'The email of the user' })
  email: string;

  @ApiProperty({ description: 'The date and time the user was created' })
  createdAt: Date;

  @ApiProperty({ description: 'The date and time the user was last updated' })
  updatedAt: Date;
}
