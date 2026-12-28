import { Controller, Delete, Get, HttpCode, Param, Put } from '@nestjs/common';
import { CurrentUser, ROLE_USER, Roles, type AuthenticatedUser } from '@collector/service-kit';
import { z } from 'zod';
import { PreferencesRepository } from '../preferences/preferences.repository.js';
import { FollowsRepository } from './follows.repository.js';

@Roles(ROLE_USER)
@Controller('follows')
export class FollowsController {
  constructor(
    private readonly follows: FollowsRepository,
    private readonly preferences: PreferencesRepository,
  ) {}

  @Get()
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.follows.findByUser(user.sub);
  }

  @Put(':articleId')
  @HttpCode(204)
  async follow(@CurrentUser() user: AuthenticatedUser, @Param('articleId', { schema: z.uuid() }) articleId: string) {
    await this.preferences.ensure(user.sub, user.email);
    await this.follows.follow(user.sub, articleId);
  }

  @Delete(':articleId')
  @HttpCode(204)
  unfollow(@CurrentUser() user: AuthenticatedUser, @Param('articleId', { schema: z.uuid() }) articleId: string) {
    return this.follows.unfollow(user.sub, articleId);
  }
}
