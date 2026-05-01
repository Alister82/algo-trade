/**
 * hooks/useWebSocket.js
 * Subscribe to live data from the WebSocket manager.
 * Falls back to mock data if backend is not reachable.
 */
import { useState, useEffect, useRef } from 'react'
import { wsManager } from '../services/websocket'

export function useWebSocket() {
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    wsManager.connect()
    const checkInterval = setInterval(() => {
      setConnected(wsManager.isConnected)
    }, 1000)
    return () => {
      clearInterval(checkInterval)
      // Do NOT disconnect on unmount — singleton is shared
    }
  }, [])

  return { connected, wsManager }
}

/** Subscribe to a specific message type */
export function useWsEvent(type, handler, deps = []) {
  const handlerRef = useRef(handler)
  handlerRef.current = handler

  useEffect(() => {
    const unsub = wsManager.on(type, (data) => handlerRef.current(data))
    return unsub
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}

export default useWebSocket
