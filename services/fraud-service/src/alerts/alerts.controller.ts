import { Body, Controller, Get, NotFoundException, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser, ROLE_ADMIN, Roles, type AuthenticatedUser } from '@collector/service-kit';
import { z } from 'zod';
import { AlertsRepository } from './alerts.repository.js';

const statusSchema = z.enum(['OUVERTE', 'TRAITEE']);
const handleSchema = z.object({ status: z.literal('TRAITEE') });

@Roles(ROLE_ADMIN)
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsRepository) {}

  @Get()
  findAll(@Query('status', { schema: statusSchema.optional() }) status?: z.infer<typeof statusSchema>) {
    return this.alerts.findAll(status);
  }

  @Patch(':id')
  async handle(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: handleSchema }) _dto: z.infer<typeof handleSchema>,
  ) {
    const alert = await this.alerts.markHandled(id, user.username ?? user.sub);
    if (!alert) {
      throw new NotFoundException('Alerte introuvable');
    }
    return alert;
  }
}
