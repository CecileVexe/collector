import { Controller, Get } from '@nestjs/common';
import { CurrentUser, ROLE_USER, Roles, type AuthenticatedUser } from '@collector/service-kit';
import { NotificationsRepository } from './notifications.repository.js';

@Roles(ROLE_USER)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsRepository) {}

  @Get()
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.notifications.findByUser(user.sub);
  }
}
