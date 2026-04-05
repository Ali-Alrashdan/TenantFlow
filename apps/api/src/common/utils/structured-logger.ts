import { Logger } from '@nestjs/common'

export interface StructuredLogEvent {
  userId?: string
  tenantId?: string
  entityId?: string
  action: string
  result: 'SUCCESS' | 'FAILURE' | 'PENDING'
  details?: Record<string, any>
  error?: string
}

const logger = new Logger('RUNTIME_TEST')

export function logEvent(eventName: string, event: StructuredLogEvent): void {
  const timestamp = new Date().toISOString()
  const logData = {
    timestamp,
    event: eventName,
    ...event,
  }
  
  const formattedLog = `[${eventName}] ${JSON.stringify(logData)}`
  
  if (event.result === 'FAILURE') {
    logger.error(formattedLog)
  } else {
    logger.log(formattedLog)
  }
}

export function logAuth(action: string, userId: string | undefined, result: 'SUCCESS' | 'FAILURE', details?: Record<string, any>, error?: string): void {
  logEvent('AUTH', { userId, action, result, details, error })
}

export function logTenant(action: string, userId: string, tenantId: string, result: 'SUCCESS' | 'FAILURE', details?: Record<string, any>, error?: string): void {
  logEvent('TENANT', { userId, tenantId, action, result, details, error })
}

export function logProject(action: string, userId: string, tenantId: string, entityId: string, result: 'SUCCESS' | 'FAILURE', details?: Record<string, any>, error?: string): void {
  logEvent('PROJECT', { userId, tenantId, entityId, action, result, details, error })
}

export function logTask(action: string, userId: string, tenantId: string, entityId: string, result: 'SUCCESS' | 'FAILURE', details?: Record<string, any>, error?: string): void {
  logEvent('TASK', { userId, tenantId, entityId, action, result, details, error })
}

export function logRedis(action: string, result: 'SUCCESS' | 'FAILURE', details?: Record<string, any>, error?: string): void {
  logEvent('REDIS', { action, result, details, error })
}

export function logWebSocket(action: string, userId: string | undefined, tenantId: string | undefined, result: 'SUCCESS' | 'FAILURE', details?: Record<string, any>, error?: string): void {
  logEvent('WEBSOCKET', { userId, tenantId, action, result, details, error })
}

export function logDashboard(action: string, userId: string, tenantId: string, result: 'SUCCESS' | 'FAILURE', details?: Record<string, any>, error?: string): void {
  logEvent('DASHBOARD', { userId, tenantId, action, result, details, error })
}

export function logMember(action: string, userId: string, tenantId: string, entityId: string | undefined, result: 'SUCCESS' | 'FAILURE', details?: Record<string, any>, error?: string): void {
  logEvent('MEMBER', { userId, tenantId, entityId, action, result, details, error })
}

export function logConcurrency(action: string, tenantId: string, entityId: string, result: 'SUCCESS' | 'FAILURE', details?: Record<string, any>, error?: string): void {
  logEvent('CONCURRENCY', { tenantId, entityId, action, result, details, error })
}
