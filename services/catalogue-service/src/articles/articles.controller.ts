import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { ROLE_USER, type AuthenticatedUser } from '../auth/authenticated-user.js';
import { CurrentUser, Public, Roles } from '../auth/decorators.js';
import {
  changePriceSchema,
  createArticleSchema,
  type ChangePriceDto,
  type CreateArticleDto,
} from './articles.schemas.js';
import { ArticlesService } from './articles.service.js';

@Controller('articles')
export class ArticlesController {
  constructor(private readonly articles: ArticlesService) {}

  @Public()
  @Get()
  findAll(@Query('categoryId', { schema: z.uuid().optional() }) categoryId?: string) {
    return this.articles.findAll(categoryId);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', { schema: z.uuid() }) id: string) {
    return this.articles.findOne(id);
  }

  @Roles(ROLE_USER)
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body({ schema: createArticleSchema }) dto: CreateArticleDto) {
    return this.articles.create(user, dto);
  }

  @Roles(ROLE_USER)
  @Patch(':id/price')
  changePrice(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: changePriceSchema }) dto: ChangePriceDto,
  ) {
    return this.articles.changePrice(user, id, dto.price);
  }
}
