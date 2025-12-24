import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export enum SortOrder {
  ASC = 'ASC',
  DESC = 'DESC',
}

export enum SortBy {
  PUBLICATION_DATE = 'publicationDate',
  TITLE = 'title',
}

export class QueryArticleDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  author?: string; 

  @IsOptional()
  @IsDateString()
  publicationDate?: string;

  @IsOptional()
  @IsEnum(SortBy)
  sortBy: SortBy = SortBy.PUBLICATION_DATE;

  @IsOptional()
  @IsEnum(SortOrder)
  order: SortOrder = SortOrder.DESC; 
}
