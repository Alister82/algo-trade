/**
 * services/websocket.js
 * Singleton WebSocket manager for real-time data
 */

const WS_URL = import.meta.env.VITE_WS_URL ?? 'ws://localhost:8000/ws'

class WebSocketManager {
  constructor() {
    this.socket     = null
    this.listeners  = { prices: [], signal: [], portfolio: [], error: [] }
    this.reconnectDelay = 2000
    this.reconnectTimer = null
    this.intentionallyClosed = false
  }

  connect() {
    if (this.socket?.readyState === WebSocket.OPEN) return
    this.intentionallyClosed = false
    try {
      this.socket = new WebSocket(WS_URL)
      this.socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          const handlers = this.listeners[msg.type] ?? []
          handlers.forEach(fn => fn(msg.data))
        } catch {}
      }
      this.socket.onclose = () => {
        if (!this.intentionallyClosed) {
          this.reconnectTimer = setTimeout(() => this.connect(), this.reconnectDelay)
        }
      }
      this.socket.onerror = (err) => {
        this.listeners.error.forEach(fn => fn(err))
      }
    } catch {}
  }

  disconnect() {
    this.intentionallyClosed = true
    clearTimeout(this.reconnectTimer)
    this.socket?.close()
    this.socket = null
  }

  on(type, fn) {
    if (!this.listeners[type]) this.listeners[type] = []
    this.listeners[type].push(fn)
    return () => this.off(type, fn)   // returns unsubscribe fn
  }

  off(type, fn) {
    this.listeners[type] = (this.listeners[type] ?? []).filter(f => f !== fn)
  }

  get isConnected() {
    return this.socket?.readyState === WebSocket.OPEN
  }
}

// Export singleton
export const wsManager = new WebSocketManager()
export default wsManager
