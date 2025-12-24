import { Injectable, CanActivate, ExecutionContext, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ArticleService } from '../article.service';

@Injectable()
export class OnlyAuthorGuard implements CanActivate {
  constructor(private readonly articleService: ArticleService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const articleId = +request.params.id;

    if (!user || !articleId) {
      return false; 
    }

    try {
      const article = await this.articleService.findOne(articleId); 
      
      if (article.author.id !== user.id) {
        throw new ForbiddenException("You are not the author of this article.");
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException(`Article with ID ${articleId} not found`);
      }
      throw error;
    }

    return true;
  }
}
