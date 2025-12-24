import { IsString, IsNotEmpty, IsDateString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateArticleDto {
  @ApiProperty({ example: 'My First Article', description: 'The title of the article' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'A short summary of the article.', description: 'A brief description of the article' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'The full content of the article goes here...', description: 'The main body of the article' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional({ example: '2025-12-25', description: 'Optional: The date when the article should be published. Defaults to creation date if not provided.' })
  @IsOptional()
  @IsDateString()
  publicationDate?: string;
}