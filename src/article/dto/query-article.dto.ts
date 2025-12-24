import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';

export enum SortOrder {
  ASC = 'ASC',
  DESC = 'DESC',
}

export enum SortBy {
  PUBLICATION_DATE = 'publicationDate',
  TITLE = 'title',
}

export class QueryArticleDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: "Filter by author's name" })
  @IsOptional()
  @IsString()
  author?: string;

  @ApiPropertyOptional({
    description: 'Filter for articles published on or after this date',
    example: '2025-12-25',
  })
  @IsOptional()
  @IsDateString()
  publishedAfter?: string;

  @ApiPropertyOptional({
    description: 'Filter for articles published on or before this date',
    example: '2026-01-01',
  })
  @IsOptional()
  @IsDateString()
  publishedBefore?: string;

  @ApiPropertyOptional({ enum: SortBy, description: 'Sort by field', default: SortBy.PUBLICATION_DATE })
  @IsOptional()
  @IsEnum(SortBy)
  sortBy: SortBy = SortBy.PUBLICATION_DATE;

  @ApiPropertyOptional({ enum: SortOrder, description: 'Sort order', default: SortOrder.DESC })
  @IsOptional()
  @IsEnum(SortOrder)
  order: SortOrder = SortOrder.DESC;
}
