import { Global, Module } from '@nestjs/common';
import { EventBusService } from './event-bus.service';

/**
 * Global Event Bus Module — provides EventBusService everywhere
 *
 * No external dependencies — built on Node.js EventEmitter.
 * Import in AppModule and EventBusService is available in ALL modules.
 *
 * Usage in any service:
 *   constructor(private readonly eventBus: EventBusService) {}
 *
 *   // Emit events
 *   this.eventBus.emit('cashback.approved', { ... });
 *
 *   // Listen to events (in onModuleInit)
 *   this.eventBus.on('cashback.approved', async (payload) => { ... });
 */
@Global()
@Module({
  providers: [EventBusService],
  exports: [EventBusService],
})
export class EventBusModule {}
