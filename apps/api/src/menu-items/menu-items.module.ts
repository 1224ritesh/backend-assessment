import { Module } from '@nestjs/common';
import { MenuItemsService } from './menu-items.service.js';
import { MenuItemsResolver } from './menu-items.resolver.js';

@Module({
  providers: [MenuItemsService, MenuItemsResolver],
})
export class MenuItemsModule {}
