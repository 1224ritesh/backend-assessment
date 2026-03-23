import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { PaymentsResolver } from './payments.resolver.js';

@Module({
  providers: [PaymentsService, PaymentsResolver],
})
export class PaymentsModule {}
