import { useCallback, useEffect, useRef, useState } from "react"
import api from "../api"
import { getCurrentUserId } from "../utils/auth"

function TaskChat({ task, onClose }) {
    const [messages, setMessages] = useState([])
    const [participants, setParticipants] = useState([])
    const [text, setText] = useState("")
    const [isSending, setIsSending] = useState(false)
    const messagesEndRef = useRef(null)
    const currentUserId = getCurrentUserId()

    const fetchMessages = useCallback(async () => {
        try {
            const result = await api.get(`/api/content/tasks/${task.id}/messages/`)
            setMessages(result.data)
        } catch (error) {
            console.error(error)
        }
    }, [task.id])

    useEffect(() => {
        const participantIds = [...new Set([task.author, ...(task.workers ?? [])])]
        Promise.all(
            participantIds.map((id) =>
                api.get(`/api/users/${id}/`).then((res) => res.data)
            )
        )
            .then(setParticipants)
            .catch((error) => console.error(error))
    }, [task.author, task.workers])

    useEffect(() => {
        fetchMessages()
        const interval = setInterval(fetchMessages, 4000)
        return () => clearInterval(interval)
    }, [fetchMessages])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages])

    const handleSubmit = async (e) => {
        e.preventDefault()
        const trimmed = text.trim()
        if (!trimmed || isSending) {
            return
        }

        setIsSending(true)
        try {
            await api.post(`/api/content/tasks/${task.id}/messages/`, { text: trimmed })
            setText("")
            await fetchMessages()
        } catch (error) {
            alert(error.response?.data?.detail ?? "Не удалось отправить сообщение")
        } finally {
            setIsSending(false)
        }
    }

    const formatTime = (value) =>
        new Date(value).toLocaleString("ru-RU", {
            day: "2-digit",
            month: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        })

    return (
        <div className="taskChat">
            <div className="taskChat-header">
                <button
                    type="button"
                    className="closeTaskBTN"
                    onClick={onClose}
                    aria-label="Закрыть чат"
                >
                    ×
                </button>
                <h1 className="taskChat-title">Чат задачи</h1>
                <p className="taskChat-participants">
                    {participants.length > 0
                        ? participants.map((user) => user.username).join(", ")
                        : "Участники загружаются…"}
                </p>
            </div>

            <div className="taskChat-messages">
                {messages.length === 0 && (
                    <p className="taskChat-empty">Сообщений пока нет. Напишите первым.</p>
                )}
                {messages.map((message) => {
                    const isOwn = message.author === currentUserId
                    return (
                        <div
                            key={message.id}
                            className={`taskChat-message ${isOwn ? "own" : "other"}`}
                        >
                            {!isOwn && (
                                <span className="taskChat-author">{message.author_username}</span>
                            )}
                            <p className="taskChat-text">{message.text}</p>
                            <span className="taskChat-time">{formatTime(message.created_at)}</span>
                        </div>
                    )
                })}
                <div ref={messagesEndRef} />
            </div>

            <form className="taskChat-form" onSubmit={handleSubmit}>
                <input
                    className="taskChat-input"
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Введите сообщение…"
                    maxLength={2000}
                    disabled={isSending}
                />
                <button className="taskChat-send" type="submit" disabled={isSending || !text.trim()}>
                    Отправить
                </button>
            </form>
        </div>
    )
}

export default TaskChat
