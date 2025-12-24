import { IsString, IsNotEmpty, IsDateString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateArticleDto {
  @ApiProperty({ example: 'My First Article', description: 'The title of the article' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'This is the content of the article.', description: 'The main content of the article' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({ example: '2025-12-25T12:00:00.000Z', description: 'Optional: The date when the article should be published. Defaults to creation date if not provided.' })
  @IsOptional()
  @IsDateString()
  publicationDate?: string;
}