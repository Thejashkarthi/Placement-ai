import { useEffect, useRef, useState } from 'react'

export function useWebSocket(userId: string | null) {
    const ws = useRef<WebSocket | null>(null)
    const [lastMessage, setLastMessage] = useState<any>(null)
    const [isConnected, setIsConnected] = useState(false)

    useEffect(() => {
        if (!userId) return
        const url = `${process.env.NEXT_PUBLIC_BACKEND_URL?.replace('http', 'ws') || 'ws://localhost:8000'}/ws/${userId}`

        ws.current = new WebSocket(url)

        ws.current.onopen = () => setIsConnected(true)
        ws.current.onclose = () => {
            setIsConnected(false)
            setTimeout(() => setIsConnected(false), 3000)
        }
        ws.current.onmessage = (event) => {
            try {
                setLastMessage(JSON.parse(event.data))
            } catch { }
        }

        return () => {
            ws.current?.close()
        }
    }, [userId])

    return { lastMessage, isConnected }
}
