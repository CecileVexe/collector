import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser, ROLE_USER, Roles, type AuthenticatedUser } from '@collector/service-kit';
import { z } from 'zod';
import { PreferencesRepository } from './preferences.repository.js';

const preferencesSchema = z.object({ emailEnabled: z.boolean() });

@Roles(ROLE_USER)
@Controller('preferences')
export class PreferencesController {
  constructor(private readonly preferences: PreferencesRepository) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser) {
    return this.preferences.ensure(user.sub, user.email);
  }

  @Put()
  update(@CurrentUser() user: AuthenticatedUser, @Body({ schema: preferencesSchema }) dto: z.infer<typeof preferencesSchema>) {
    return this.preferences.setEmailEnabled(user.sub, dto.emailEnabled, user.email);
  }
}
