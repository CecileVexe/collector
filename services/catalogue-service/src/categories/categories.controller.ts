import { Body, Controller, Get, NotFoundException, Param, Patch, Post } from '@nestjs/common';
import { z } from 'zod';
import { ROLE_ADMIN } from '../auth/authenticated-user.js';
import { Public, Roles } from '../auth/decorators.js';
import { CategoriesRepository } from './categories.repository.js';

const categorySchema = z.object({ name: z.string().trim().min(2).max(80) });
type CategoryDto = z.infer<typeof categorySchema>;

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesRepository) {}

  @Public()
  @Get()
  findAll() {
    return this.categories.findAll();
  }

  @Roles(ROLE_ADMIN)
  @Post()
  create(@Body({ schema: categorySchema }) dto: CategoryDto) {
    return this.categories.create(dto.name);
  }

  @Roles(ROLE_ADMIN)
  @Patch(':id')
  async rename(@Param('id', { schema: z.uuid() }) id: string, @Body({ schema: categorySchema }) dto: CategoryDto) {
    const category = await this.categories.rename(id, dto.name);
    if (!category) {
      throw new NotFoundException('Catégorie introuvable');
    }
    return category;
  }
}
