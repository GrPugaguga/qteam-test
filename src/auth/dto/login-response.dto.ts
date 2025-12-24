import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseDto {
  @ApiProperty({
    example: 'ey....',
    description: 'The JWT access token',
  })
  accessToken: string;
}
