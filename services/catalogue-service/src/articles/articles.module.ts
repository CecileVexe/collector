import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module.js';
import { OutboxModule } from '../outbox/outbox.module.js';
import { ArticlesController } from './articles.controller.js';
import { ArticlesRepository } from './articles.repository.js';
import { ArticlesService } from './articles.service.js';

@Module({
  imports: [CategoriesModule, OutboxModule],
  controllers: [ArticlesController],
  providers: [ArticlesRepository, ArticlesService],
})
export class ArticlesModule {}
