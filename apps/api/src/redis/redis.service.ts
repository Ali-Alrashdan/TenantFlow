import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import { RedisClientType } from 'redis'
import { randomUUID } from 'crypto'
import {
  BoardEvent,
  BoardEventType,
  PresenceInfo,
  PresenceUpdatePayload,
} from '@shared/types'
import { logRedis } from '../common/utils/structured-logger'

export interface LockResult {
  acquired: boolean
  lockId: string | null
}

export { BoardEvent, BoardEventType, PresenceInfo, PresenceUpdatePayload }

export type MessageHandler = (channel: string, message: string) => void

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name)
  
  private readonly LOCK_PREFIX = 'lock:'
  private readonly PRESENCE_PREFIX = 'presence:'
  private readonly CHANNEL_PREFIX = 'channel:'
  
  private readonly DEFAULT_LOCK_TTL = 10
  private readonly DEFAULT_PRESENCE_TTL = 60
  private readonly HEARTBEAT_INTERVAL = 30
  
  private subscriber: RedisClientType | null = null
  private messageHandlers = new Map<string, Set<MessageHandler>>()
  private heartbeatIntervals = new Map<string, NodeJS.Timeout>()

  constructor(
    @Inject('REDIS_CLIENT') private readonly client: RedisClientType,
    @Inject('REDIS_SUBSCRIBER') private readonly subscriberClient: RedisClientType,
  ) {
    this.subscriber = this.subscriberClient
    this.setupSubscriberHandlers()
  }

  async onModuleDestroy() {
    for (const interval of this.heartbeatIntervals.values()) {
      clearInterval(interval)
    }
    this.heartbeatIntervals.clear()
    
    if (this.subscriber) {
      await this.subscriber.quit()
    }
  }

  private setupSubscriberHandlers() {
    if (!this.subscriber) return
    
    this.subscriber.on('message', (channel: string, message: string) => {
      const handlers = this.messageHandlers.get(channel)
      if (handlers) {
        handlers.forEach(handler => {
          try {
            handler(channel, message)
          } catch (error) {
            this.logger.error(`Error in message handler for ${channel}:`, error)
          }
        })
      }
    })
  }

  // ============================================
  // SCOPED KEY/CHANNEL HELPERS
  // ============================================

  getBoardLockKey(tenantId: string, projectId: string): string {
    return `${this.LOCK_PREFIX}board:${tenantId}:${projectId}`
  }

  getTaskLockKey(tenantId: string, taskId: string): string {
    return `${this.LOCK_PREFIX}task:${tenantId}:${taskId}`
  }

  getColumnLockKey(tenantId: string, projectId: string, status: string): string {
    return `${this.LOCK_PREFIX}column:${tenantId}:${projectId}:${status}`
  }

  getBoardChannel(tenantId: string, projectId: string): string {
    return `${this.CHANNEL_PREFIX}board:${tenantId}:${projectId}`
  }

  getTenantChannel(tenantId: string): string {
    return `${this.CHANNEL_PREFIX}tenant:${tenantId}`
  }

  getPresenceKey(tenantId: string, projectId: string): string {
    return `${this.PRESENCE_PREFIX}board:${tenantId}:${projectId}`
  }

  getUserPresenceKey(tenantId: string, projectId: string, userId: string): string {
    return `${this.PRESENCE_PREFIX}user:${tenantId}:${projectId}:${userId}`
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key)
      return value ? JSON.parse(value) : null
    } catch (error) {
      this.logger.error(`Error getting key ${key}:`, error)
      return null
    }
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value)
      if (ttl) {
        await this.client.setEx(key, ttl, serialized)
      } else {
        await this.client.set(key, serialized)
      }
    } catch (error) {
      this.logger.error(`Error setting key ${key}:`, error)
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.client.del(key)
    } catch (error) {
      this.logger.error(`Error deleting key ${key}:`, error)
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key)
      return result === 1
    } catch (error) {
      this.logger.error(`Error checking key ${key}:`, error)
      return false
    }
  }

  async flushAll(): Promise<void> {
    try {
      await this.client.flushAll()
    } catch (error) {
      this.logger.error('Error flushing Redis:', error)
    }
  }

  async acquireLock(
    resource: string,
    ttlSeconds: number = this.DEFAULT_LOCK_TTL,
  ): Promise<LockResult> {
    const lockKey = `${this.LOCK_PREFIX}${resource}`
    const lockId = randomUUID()

    try {
      const result = await this.client.set(lockKey, lockId, {
        NX: true,
        EX: ttlSeconds,
      })

      if (result === 'OK') {
        this.logger.debug(`Lock acquired for ${resource} with id ${lockId}`)
        logRedis('LOCK_ACQUIRE', 'SUCCESS', { resource, lockId })
        return { acquired: true, lockId }
      }

      this.logger.debug(`Failed to acquire lock for ${resource} - already locked`)
      logRedis('LOCK_ACQUIRE', 'FAILURE', { resource }, 'Already locked')
      return { acquired: false, lockId: null }
    } catch (error) {
      this.logger.error(`Error acquiring lock for ${resource}:`, error)
      return { acquired: false, lockId: null }
    }
  }

  async releaseLock(resource: string, lockId: string): Promise<boolean> {
    const lockKey = `${this.LOCK_PREFIX}${resource}`

    const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `

    try {
      const result = await this.client.eval(luaScript, {
        keys: [lockKey],
        arguments: [lockId],
      })

      const released = result === 1
      if (released) {
        this.logger.debug(`Lock released for ${resource}`)
        logRedis('LOCK_RELEASE', 'SUCCESS', { resource, lockId })
      } else {
        this.logger.warn(`Failed to release lock for ${resource} - lock not owned or expired`)
        logRedis('LOCK_RELEASE', 'FAILURE', { resource, lockId }, 'Lock not owned or expired')
      }
      return released
    } catch (error) {
      this.logger.error(`Error releasing lock for ${resource}:`, error)
      return false
    }
  }

  async withLock<T>(
    resource: string,
    fn: () => Promise<T>,
    options: { ttlSeconds?: number; retries?: number; retryDelayMs?: number } = {},
  ): Promise<{ success: boolean; result?: T; error?: string }> {
    const { ttlSeconds = this.DEFAULT_LOCK_TTL, retries = 3, retryDelayMs = 100 } = options

    let lockResult: LockResult = { acquired: false, lockId: null }
    let attempts = 0

    while (attempts < retries) {
      lockResult = await this.acquireLock(resource, ttlSeconds)
      if (lockResult.acquired) break

      attempts++
      if (attempts < retries) {
        await this.sleep(retryDelayMs * attempts)
      }
    }

    if (!lockResult.acquired || !lockResult.lockId) {
      return {
        success: false,
        error: `Could not acquire lock for ${resource} after ${retries} attempts`,
      }
    }

    try {
      const result = await fn()
      return { success: true, result }
    } catch (error) {
      this.logger.error(`Error executing locked operation for ${resource}:`, error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    } finally {
      await this.releaseLock(resource, lockResult.lockId)
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  // ============================================
  // PUB/SUB METHODS
  // ============================================

  async publish(channel: string, message: Record<string, any>): Promise<number> {
    try {
      const serialized = JSON.stringify(message)
      const subscribers = await this.client.publish(channel, serialized)
      this.logger.debug(`Published to ${channel}, ${subscribers} subscribers received`)
      logRedis('PUBSUB_PUBLISH', 'SUCCESS', { channel, subscribers })
      return subscribers
    } catch (error) {
      this.logger.error(`Error publishing to ${channel}:`, error)
      return 0
    }
  }

  async subscribe(channel: string, handler: MessageHandler): Promise<void> {
    if (!this.subscriber) {
      this.logger.error('Subscriber client not available')
      return
    }

    try {
      if (!this.messageHandlers.has(channel)) {
        this.messageHandlers.set(channel, new Set())
        await this.subscriber.subscribe(channel, (message, ch) => {
          const handlers = this.messageHandlers.get(ch)
          if (handlers) {
            handlers.forEach(h => {
              try {
                h(ch, message)
              } catch (error) {
                this.logger.error(`Error in message handler for ${ch}:`, error)
              }
            })
          }
        })
        this.logger.debug(`Subscribed to channel: ${channel}`)
      }
      
      this.messageHandlers.get(channel)!.add(handler)
    } catch (error) {
      this.logger.error(`Error subscribing to ${channel}:`, error)
    }
  }

  async unsubscribe(channel: string, handler?: MessageHandler): Promise<void> {
    if (!this.subscriber) return

    try {
      const handlers = this.messageHandlers.get(channel)
      if (!handlers) return

      if (handler) {
        handlers.delete(handler)
        if (handlers.size === 0) {
          this.messageHandlers.delete(channel)
          await this.subscriber.unsubscribe(channel)
          this.logger.debug(`Unsubscribed from channel: ${channel}`)
        }
      } else {
        this.messageHandlers.delete(channel)
        await this.subscriber.unsubscribe(channel)
        this.logger.debug(`Unsubscribed from channel: ${channel}`)
      }
    } catch (error) {
      this.logger.error(`Error unsubscribing from ${channel}:`, error)
    }
  }

  async publishBoardEvent(event: BoardEvent): Promise<number> {
    const channel = this.getBoardChannel(event.tenantId, event.projectId)
    return this.publish(channel, event)
  }

  async subscribeToBoardEvents(
    tenantId: string,
    projectId: string,
    handler: (event: BoardEvent) => void,
  ): Promise<() => Promise<void>> {
    const channel = this.getBoardChannel(tenantId, projectId)
    
    const wrappedHandler: MessageHandler = (_ch, message) => {
      try {
        const event = JSON.parse(message) as BoardEvent
        handler(event)
      } catch (error) {
        this.logger.error('Error parsing board event:', error)
      }
    }

    await this.subscribe(channel, wrappedHandler)
    
    return async () => {
      await this.unsubscribe(channel, wrappedHandler)
    }
  }

  // ============================================
  // PRESENCE TRACKING METHODS
  // ============================================

  async joinBoard(
    tenantId: string,
    projectId: string,
    userId: string,
    userName: string,
  ): Promise<PresenceInfo[]> {
    const presenceKey = this.getPresenceKey(tenantId, projectId)
    const userKey = this.getUserPresenceKey(tenantId, projectId, userId)
    const now = new Date().toISOString()

    const presenceInfo: PresenceInfo = {
      userId,
      userName,
      joinedAt: now,
      lastHeartbeat: now,
    }

    try {
      await this.client.hSet(presenceKey, userId, JSON.stringify(presenceInfo))
      await this.client.expire(presenceKey, this.DEFAULT_PRESENCE_TTL * 2)
      
      await this.client.setEx(userKey, this.DEFAULT_PRESENCE_TTL, now)

      this.startHeartbeat(tenantId, projectId, userId)

      const boardChannel = this.getBoardChannel(tenantId, projectId)
      await this.publish(boardChannel, {
        type: 'user-joined',
        tenantId,
        projectId,
        userId,
        userName,
        timestamp: now,
      })

      return this.getBoardViewers(tenantId, projectId)
    } catch (error) {
      this.logger.error(`Error joining board ${projectId}:`, error)
      return []
    }
  }

  async leaveBoard(
    tenantId: string,
    projectId: string,
    userId: string,
  ): Promise<void> {
    const presenceKey = this.getPresenceKey(tenantId, projectId)
    const userKey = this.getUserPresenceKey(tenantId, projectId, userId)
    const heartbeatKey = `${tenantId}:${projectId}:${userId}`

    try {
      const interval = this.heartbeatIntervals.get(heartbeatKey)
      if (interval) {
        clearInterval(interval)
        this.heartbeatIntervals.delete(heartbeatKey)
      }

      await this.client.hDel(presenceKey, userId)
      await this.client.del(userKey)

      const boardChannel = this.getBoardChannel(tenantId, projectId)
      await this.publish(boardChannel, {
        type: 'user-left',
        tenantId,
        projectId,
        userId,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      this.logger.error(`Error leaving board ${projectId}:`, error)
    }
  }

  async getBoardViewers(tenantId: string, projectId: string): Promise<PresenceInfo[]> {
    const presenceKey = this.getPresenceKey(tenantId, projectId)

    try {
      const viewers = await this.client.hGetAll(presenceKey)
      const now = Date.now()
      const validViewers: PresenceInfo[] = []
      const staleUsers: string[] = []

      for (const [userId, data] of Object.entries(viewers)) {
        try {
          const info = JSON.parse(data) as PresenceInfo
          const lastHeartbeat = new Date(info.lastHeartbeat).getTime()
          
          if (now - lastHeartbeat < this.DEFAULT_PRESENCE_TTL * 1000) {
            validViewers.push(info)
          } else {
            staleUsers.push(userId)
          }
        } catch {
          staleUsers.push(userId)
        }
      }

      if (staleUsers.length > 0) {
        await this.client.hDel(presenceKey, staleUsers)
        this.logger.debug(`Cleaned up ${staleUsers.length} stale presence entries`)
      }

      return validViewers
    } catch (error) {
      this.logger.error(`Error getting board viewers for ${projectId}:`, error)
      return []
    }
  }

  async heartbeat(tenantId: string, projectId: string, userId: string): Promise<void> {
    const presenceKey = this.getPresenceKey(tenantId, projectId)
    const userKey = this.getUserPresenceKey(tenantId, projectId, userId)
    const now = new Date().toISOString()

    try {
      const existing = await this.client.hGet(presenceKey, userId)
      if (existing) {
        const info = JSON.parse(existing) as PresenceInfo
        info.lastHeartbeat = now
        await this.client.hSet(presenceKey, userId, JSON.stringify(info))
        await this.client.expire(presenceKey, this.DEFAULT_PRESENCE_TTL * 2)
      }
      
      await this.client.setEx(userKey, this.DEFAULT_PRESENCE_TTL, now)
    } catch (error) {
      this.logger.error(`Error updating heartbeat for user ${userId}:`, error)
    }
  }

  private startHeartbeat(tenantId: string, projectId: string, userId: string): void {
    const key = `${tenantId}:${projectId}:${userId}`
    
    if (this.heartbeatIntervals.has(key)) {
      clearInterval(this.heartbeatIntervals.get(key)!)
    }

    const interval = setInterval(() => {
      this.heartbeat(tenantId, projectId, userId).catch(err => {
        this.logger.error(`Heartbeat failed for ${key}:`, err)
      })
    }, this.HEARTBEAT_INTERVAL * 1000)

    this.heartbeatIntervals.set(key, interval)
  }

  async isUserOnBoard(tenantId: string, projectId: string, userId: string): Promise<boolean> {
    const userKey = this.getUserPresenceKey(tenantId, projectId, userId)
    try {
      return await this.exists(userKey)
    } catch {
      return false
    }
  }

  async getBoardViewerCount(tenantId: string, projectId: string): Promise<number> {
    const viewers = await this.getBoardViewers(tenantId, projectId)
    return viewers.length
  }

  // ============================================
  // DISTRIBUTED LOCK HELPERS (SCOPED)
  // ============================================

  async acquireBoardLock(
    tenantId: string,
    projectId: string,
    ttlSeconds?: number,
  ): Promise<LockResult> {
    const lockKey = this.getBoardLockKey(tenantId, projectId)
    return this.acquireLock(lockKey, ttlSeconds)
  }

  async releaseBoardLock(
    tenantId: string,
    projectId: string,
    lockId: string,
  ): Promise<boolean> {
    const lockKey = this.getBoardLockKey(tenantId, projectId)
    return this.releaseLock(lockKey, lockId)
  }

  async withBoardLock<T>(
    tenantId: string,
    projectId: string,
    fn: () => Promise<T>,
    options?: { ttlSeconds?: number; retries?: number; retryDelayMs?: number },
  ): Promise<{ success: boolean; result?: T; error?: string }> {
    const lockKey = this.getBoardLockKey(tenantId, projectId)
    return this.withLock(lockKey, fn, options)
  }

  async acquireTaskLock(
    tenantId: string,
    taskId: string,
    ttlSeconds?: number,
  ): Promise<LockResult> {
    const lockKey = this.getTaskLockKey(tenantId, taskId)
    return this.acquireLock(lockKey, ttlSeconds)
  }

  async releaseTaskLock(
    tenantId: string,
    taskId: string,
    lockId: string,
  ): Promise<boolean> {
    const lockKey = this.getTaskLockKey(tenantId, taskId)
    return this.releaseLock(lockKey, lockId)
  }

  async withTaskLock<T>(
    tenantId: string,
    taskId: string,
    fn: () => Promise<T>,
    options?: { ttlSeconds?: number; retries?: number; retryDelayMs?: number },
  ): Promise<{ success: boolean; result?: T; error?: string }> {
    const lockKey = this.getTaskLockKey(tenantId, taskId)
    return this.withLock(lockKey, fn, options)
  }

  async acquireColumnLock(
    tenantId: string,
    projectId: string,
    status: string,
    ttlSeconds?: number,
  ): Promise<LockResult> {
    const lockKey = this.getColumnLockKey(tenantId, projectId, status)
    return this.acquireLock(lockKey, ttlSeconds)
  }

  async releaseColumnLock(
    tenantId: string,
    projectId: string,
    status: string,
    lockId: string,
  ): Promise<boolean> {
    const lockKey = this.getColumnLockKey(tenantId, projectId, status)
    return this.releaseLock(lockKey, lockId)
  }

  async withColumnLock<T>(
    tenantId: string,
    projectId: string,
    status: string,
    fn: () => Promise<T>,
    options?: { ttlSeconds?: number; retries?: number; retryDelayMs?: number },
  ): Promise<{ success: boolean; result?: T; error?: string }> {
    const lockKey = this.getColumnLockKey(tenantId, projectId, status)
    return this.withLock(lockKey, fn, options)
  }
}
