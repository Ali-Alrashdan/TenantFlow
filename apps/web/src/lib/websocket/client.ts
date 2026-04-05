'use client'

import { io, Socket } from 'socket.io-client'
import type {
  RealtimeEventType,
  TaskCreatedPayload,
  TaskUpdatedPayload,
  TaskMovedPayload,
  TaskDeletedPayload,
  TaskCommentedPayload,
  TasksReorderedPayload,
  PresenceUpdatePayload,
  JoinProjectResponse,
  PresenceInfo,
} from '@shared/types'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001'

type EventCallback<T = any> = (payload: T) => void

interface WebSocketClientOptions {
  autoConnect?: boolean
  reconnection?: boolean
  reconnectionAttempts?: number
  reconnectionDelay?: number
}

class WebSocketClient {
  private socket: Socket | null = null
  private token: string | null = null
  private currentTenantId: string | null = null
  private currentProjectId: string | null = null
  private listeners: Map<string, Set<EventCallback>> = new Map()
  private isConnected: boolean = false

  connect(token: string, options: WebSocketClientOptions = {}) {
    if (this.socket?.connected) {
      return
    }

    this.token = token

    this.socket = io(WS_URL, {
      auth: { token },
      autoConnect: options.autoConnect ?? true,
      reconnection: options.reconnection ?? true,
      reconnectionAttempts: options.reconnectionAttempts ?? 5,
      reconnectionDelay: options.reconnectionDelay ?? 1000,
      transports: ['websocket', 'polling'],
    })

    this.setupEventHandlers()
  }

  private setupEventHandlers() {
    if (!this.socket) return

    this.socket.on('connect', () => {
      this.isConnected = true
      this.emit('connection:established', { connected: true })
    })

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false
      this.emit('connection:lost', { reason })
    })

    this.socket.on('connect_error', (error) => {
      console.error('[WS] Connection error:', error.message)
      this.emit('connection:error', { error: error.message })
    })

    // Task events
    this.socket.on('task:created', (payload: TaskCreatedPayload) => {
      this.emit('task:created', payload)
    })

    this.socket.on('task:updated', (payload: TaskUpdatedPayload) => {
      this.emit('task:updated', payload)
    })

    this.socket.on('task:moved', (payload: TaskMovedPayload) => {
      this.emit('task:moved', payload)
    })

    this.socket.on('task:deleted', (payload: TaskDeletedPayload) => {
      this.emit('task:deleted', payload)
    })

    this.socket.on('task:commented', (payload: TaskCommentedPayload) => {
      this.emit('task:commented', payload)
    })

    this.socket.on('tasks:reordered', (payload: TasksReorderedPayload) => {
      this.emit('tasks:reordered', payload)
    })

    // Presence events
    this.socket.on('presence:updated', (payload: PresenceUpdatePayload) => {
      this.emit('presence:updated', payload)
    })

    this.socket.on('user:joined', (payload: PresenceUpdatePayload) => {
      this.emit('user:joined', payload)
    })

    this.socket.on('user:left', (payload: PresenceUpdatePayload) => {
      this.emit('user:left', payload)
    })

    // Board refresh event
    this.socket.on('board:refresh', (payload: any) => {
      this.emit('board:refresh', payload)
    })
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
    this.isConnected = false
    this.currentTenantId = null
    this.currentProjectId = null
    this.listeners.clear()
  }

  joinTenant(tenantId: string): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.socket?.connected) {
        resolve(false)
        return
      }

      this.socket.emit('join-tenant', { tenantId }, (response: { success: boolean }) => {
        if (response.success) {
          this.currentTenantId = tenantId
        }
        resolve(response.success)
      })
    })
  }

  leaveTenant(tenantId: string): void {
    if (!this.socket?.connected) return
    this.socket.emit('leave-tenant', { tenantId })
    if (this.currentTenantId === tenantId) {
      this.currentTenantId = null
    }
  }

  joinProject(tenantId: string, projectId: string): Promise<JoinProjectResponse | null> {
    return new Promise((resolve) => {
      if (!this.socket?.connected) {
        resolve(null)
        return
      }

      this.socket.emit(
        'join-project',
        { tenantId, projectId },
        (response: JoinProjectResponse) => {
          if (response.success) {
            this.currentProjectId = projectId
          }
          resolve(response)
        }
      )
    })
  }

  leaveProject(tenantId: string, projectId: string): void {
    if (!this.socket?.connected) return
    this.socket.emit('leave-project', { tenantId, projectId })
    if (this.currentProjectId === projectId) {
      this.currentProjectId = null
    }
  }

  sendHeartbeat(tenantId: string, projectId: string): void {
    if (!this.socket?.connected) return
    this.socket.emit('heartbeat', { tenantId, projectId })
  }

  getViewers(tenantId: string, projectId: string): Promise<PresenceInfo[]> {
    return new Promise((resolve) => {
      if (!this.socket?.connected) {
        resolve([])
        return
      }

      this.socket.emit(
        'get-viewers',
        { tenantId, projectId },
        (response: { success: boolean; viewers: PresenceInfo[] }) => {
          resolve(response.viewers || [])
        }
      )
    })
  }

  on<T = any>(event: string, callback: EventCallback<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(callback)

    return () => {
      this.listeners.get(event)?.delete(callback)
    }
  }

  off(event: string, callback?: EventCallback): void {
    if (callback) {
      this.listeners.get(event)?.delete(callback)
    } else {
      this.listeners.delete(event)
    }
  }

  private emit(event: string, payload: any): void {
    this.listeners.get(event)?.forEach((callback) => {
      try {
        callback(payload)
      } catch (error) {
        console.error(`[WS] Error in event handler for ${event}:`, error)
      }
    })
  }

  get connected(): boolean {
    return this.isConnected
  }

  get tenantId(): string | null {
    return this.currentTenantId
  }

  get projectId(): string | null {
    return this.currentProjectId
  }
}

export const wsClient = new WebSocketClient()
export default wsClient
