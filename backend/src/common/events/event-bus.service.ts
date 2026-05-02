import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { EventEmitter } from 'events';
import { EventMap, AppEventName, BaseEventPayload } from './event-types';

/**
 * Type-safe handler function
 */
type EventHandler<T> = (payload: T) => void | Promise<void>;

/**
 * Subscription handle — call unsubscribe() to remove listener
 */
export interface EventSubscription {
  unsubscribe: () => void;
}

/**
 * EventBus — lightweight, type-safe, async event bus for domain events
 *
 * Built on Node.js EventEmitter. No external dependencies.
 *
 * Features:
 * - Type-safe: emit/on are typed via EventMap
 * - Async handlers: handlers can be async, errors are caught & logged
 * - Wildcard support: subscribe to 'user.*' to catch all user events
 * - Dead letter logging: events with no handlers are logged
 * - Event history: last N events stored for debugging
 * - Subscription management: returns unsubscribe handle
 *
 * Usage:
 *   // Emit (in CashbackService)
 *   this.eventBus.emit('cashback.approved', {
 *     transactionId: 123,
 *     userId: 456,
 *     cashbackAmount: 50000,
 *     xuAmount: 5000,
 *     timestamp: new Date(),
 *   });
 *
 *   // Listen (in NotificationsService)
 *   this.eventBus.on('cashback.approved', async (payload) => {
 *     await this.sendCashbackNotification(payload.userId, payload.cashbackAmount);
 *   });
 */
@Injectable()
export class EventBusService implements OnModuleDestroy {
  private readonly logger = new Logger(EventBusService.name);
  private readonly emitter = new EventEmitter();
  private readonly eventHistory: Array<{
    event: string;
    timestamp: Date;
    payload: unknown;
  }> = [];
  private readonly MAX_HISTORY = 100;
  private readonly wildcardHandlers = new Map<
    string,
    Array<{ handler: EventHandler<unknown>; original: string }>
  >();

  constructor() {
    // Allow many listeners (we have many modules)
    this.emitter.setMaxListeners(100);
  }

  onModuleDestroy(): void {
    this.emitter.removeAllListeners();
    this.wildcardHandlers.clear();
    this.eventHistory.length = 0;
  }

  // ══════════════════════════════════════════════════════════
  // Emit
  // ══════════════════════════════════════════════════════════

  /**
   * Emit a typed domain event
   * All handlers run asynchronously — errors are caught and logged
   */
  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    // Ensure timestamp
    if (!payload.timestamp) {
      (payload as BaseEventPayload).timestamp = new Date();
    }

    // Store in history
    this.addToHistory(event as string, payload);

    // Check if anyone is listening
    const listenerCount = this.emitter.listenerCount(event as string);
    const wildcardCount = this.getWildcardListenerCount(event as string);

    if (listenerCount === 0 && wildcardCount === 0) {
      this.logger.debug(`No listeners for event: ${event as string}`);
    }

    // Emit to direct listeners
    this.emitter.emit(event as string, payload);

    // Emit to wildcard listeners
    this.emitToWildcard(event as string, payload);
  }

  /**
   * Emit a raw event (for custom/dynamic events not in EventMap)
   */
  emitRaw(event: string, payload: unknown): void {
    this.addToHistory(event, payload);
    this.emitter.emit(event, payload);
    this.emitToWildcard(event, payload);
  }

  // ══════════════════════════════════════════════════════════
  // Subscribe
  // ══════════════════════════════════════════════════════════

  /**
   * Subscribe to a typed domain event
   * @returns EventSubscription with unsubscribe() method
   */
  on<K extends keyof EventMap>(
    event: K,
    handler: EventHandler<EventMap[K]>,
  ): EventSubscription {
    const wrappedHandler = this.wrapHandler(event as string, handler);
    this.emitter.on(event as string, wrappedHandler);

    return {
      unsubscribe: () => {
        this.emitter.off(event as string, wrappedHandler);
      },
    };
  }

  /**
   * Subscribe to events matching a wildcard pattern
   * Pattern uses dot-separated segments: 'user.*' matches 'user.login', 'user.registered', etc.
   *
   * @example
   *   eventBus.onWildcard('cashback.*', (event, payload) => {
   *     console.log(`Cashback event: ${event}`, payload);
   *   });
   */
  onWildcard(
    pattern: string,
    handler: (event: string, payload: unknown) => void | Promise<void>,
  ): EventSubscription {
    const wrappedHandler: EventHandler<unknown> = (payload: unknown) => {
      // The event name is passed via a hack: we store it on the handler
      handler((wrappedHandler as any).__lastEvent || pattern, payload);
    };

    if (!this.wildcardHandlers.has(pattern)) {
      this.wildcardHandlers.set(pattern, []);
    }
    this.wildcardHandlers
      .get(pattern)!
      .push({ handler: wrappedHandler, original: pattern });

    return {
      unsubscribe: () => {
        const handlers = this.wildcardHandlers.get(pattern);
        if (handlers) {
          const idx = handlers.findIndex((h) => h.handler === wrappedHandler);
          if (idx >= 0) handlers.splice(idx, 1);
          if (handlers.length === 0) this.wildcardHandlers.delete(pattern);
        }
      },
    };
  }

  /**
   * Subscribe once — handler is removed after first call
   */
  once<K extends keyof EventMap>(
    event: K,
    handler: EventHandler<EventMap[K]>,
  ): EventSubscription {
    const wrappedHandler = this.wrapHandler(event as string, handler);
    this.emitter.once(event as string, wrappedHandler);

    return {
      unsubscribe: () => {
        this.emitter.off(event as string, wrappedHandler);
      },
    };
  }

  // ══════════════════════════════════════════════════════════
  // Query & Debug
  // ══════════════════════════════════════════════════════════

  /**
   * Get listener count for an event
   */
  listenerCount(event: AppEventName): number {
    return (
      this.emitter.listenerCount(event) + this.getWildcardListenerCount(event)
    );
  }

  /**
   * Get recent event history (for debugging/admin)
   */
  getHistory(
    limit = 50,
  ): Array<{ event: string; timestamp: Date; payload: unknown }> {
    return this.eventHistory.slice(-limit);
  }

  /**
   * Get all registered event names
   */
  getRegisteredEvents(): string[] {
    return this.emitter.eventNames() as string[];
  }

  /**
   * Get event bus stats
   */
  getStats(): {
    totalEvents: number;
    registeredListeners: number;
    wildcardPatterns: number;
    historySize: number;
  } {
    const registeredListeners = (this.emitter.eventNames() as string[]).reduce(
      (sum, name) => sum + this.emitter.listenerCount(name),
      0,
    );

    return {
      totalEvents: this.eventHistory.length,
      registeredListeners,
      wildcardPatterns: this.wildcardHandlers.size,
      historySize: this.eventHistory.length,
    };
  }

  // ══════════════════════════════════════════════════════════
  // Private helpers
  // ══════════════════════════════════════════════════════════

  /**
   * Wrap handler with error catching — prevents unhandled promise rejections
   */
  private wrapHandler<T>(
    eventName: string,
    handler: EventHandler<T>,
  ): EventHandler<T> {
    return async (payload: T) => {
      try {
        await handler(payload);
      } catch (error) {
        this.logger.error(
          `Error in event handler for "${eventName}": ${(error as Error).message}`,
          (error as Error).stack,
        );
      }
    };
  }

  /**
   * Emit to matching wildcard handlers
   */
  private emitToWildcard(event: string, payload: unknown): void {
    for (const [pattern, handlers] of this.wildcardHandlers) {
      if (this.matchWildcard(pattern, event)) {
        for (const { handler } of handlers) {
          // Store event name on handler for wildcard callback
          (handler as any).__lastEvent = event;
          try {
            const result = handler(payload);
            if (result instanceof Promise) {
              result.catch((err) => {
                this.logger.error(
                  `Error in wildcard handler "${pattern}" for "${event}": ${err.message}`,
                  err.stack,
                );
              });
            }
          } catch (error) {
            this.logger.error(
              `Error in wildcard handler "${pattern}" for "${event}": ${(error as Error).message}`,
            );
          }
        }
      }
    }
  }

  /**
   * Match wildcard pattern against event name
   * 'user.*' matches 'user.login', 'user.registered'
   * 'cashback.**' matches 'cashback.created', 'cashback.status.changed'
   * '*' matches everything
   */
  private matchWildcard(pattern: string, event: string): boolean {
    if (pattern === '*') return true;

    const patternParts = pattern.split('.');
    const eventParts = event.split('.');

    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i] === '**') return true; // matches rest
      if (patternParts[i] === '*') {
        if (i === patternParts.length - 1 && i === eventParts.length - 1)
          return true;
        continue;
      }
      if (patternParts[i] !== eventParts[i]) return false;
    }

    return patternParts.length === eventParts.length;
  }

  /**
   * Count wildcard handlers matching an event
   */
  private getWildcardListenerCount(event: string): number {
    let count = 0;
    for (const [pattern, handlers] of this.wildcardHandlers) {
      if (this.matchWildcard(pattern, event)) {
        count += handlers.length;
      }
    }
    return count;
  }

  /**
   * Add event to history ring buffer
   */
  private addToHistory(event: string, payload: unknown): void {
    this.eventHistory.push({
      event,
      timestamp: new Date(),
      payload,
    });
    // Trim to max size
    if (this.eventHistory.length > this.MAX_HISTORY) {
      this.eventHistory.splice(0, this.eventHistory.length - this.MAX_HISTORY);
    }
  }
}
