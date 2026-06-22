import { motion, AnimatePresence } from "motion/react"
import More_Button from "../assets/more.svg?react"
import { useEffect, useState } from "react"
import api from "../api"
import Select from "react-select"
import { truncateDescription } from "../utils/text"


function SubtaskElement({subtask, onUpdated, onDeleted}) {

    const [user, setUser] = useState(null)
    const formattedEndDate = new Date(subtask.end_at).toLocaleDateString("ru-Ru")
    const formattedEndTime = new Date(subtask.end_at).toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" })
    const shortDescription = truncateDescription(subtask.description)

    const [dropdownMenu, showDropdownMenu] = useState(false)
    const [transferMode, setTransferMode] = useState(false)
    const [users, setUsers] = useState([])
    const [isUpdating, setIsUpdating] = useState(false)

    useEffect(() => {
        if (subtask.worker) {
            getUser()
        } else {
            setUser(null)
        }
    }, [subtask.worker])

    const getUser = async() => {
        api
            .get(`/api/users/${subtask.worker}/`)
            .then((result) => result.data)
            .then((data) => {setUser(data)})
            .catch((error) => alert(error))
    }

    const loadUsers = async () => {
        if (users.length > 0) {
            return
        }
        try {
            const result = await api.get("/api/users/")
            setUsers(result.data.map((u) => ({ value: u.id, label: u.username })))
        } catch (error) {
            alert(error)
        }
    }

    const closeMenu = () => {
        showDropdownMenu(false)
        setTransferMode(false)
    }

    const patchSubtask = async (fields) => {
        if (isUpdating) {
            return
        }
        setIsUpdating(true)
        try {
            const result = await api.patch(`/api/content/subtasks/${subtask.id}/`, fields)
            closeMenu()
            onUpdated?.(result.data)
        } catch (error) {
            alert(error.response?.data?.detail ?? "Не удалось обновить подзадачу")
        } finally {
            setIsUpdating(false)
        }
    }

    const handleStart = () => patchSubtask({ status: 1 })

    const handleComplete = () => patchSubtask({ status: 2 })

    const handleDelete = async () => {
        if (isUpdating || !window.confirm("Удалить подзадачу?")) {
            return
        }
        setIsUpdating(true)
        try {
            await api.delete(`/api/content/subtasks/${subtask.id}/`)
            closeMenu()
            onDeleted?.(subtask.id)
        } catch (error) {
            alert(error.response?.data?.detail ?? "Не удалось удалить подзадачу")
        } finally {
            setIsUpdating(false)
        }
    }

    const handleTransferClick = async (e) => {
        e.stopPropagation()
        await loadUsers()
        setTransferMode(true)
    }

    const handleTransfer = (selectedUser) => {
        if (!selectedUser) {
            return
        }
        patchSubtask({ worker: selectedUser.value })
    }

    const statusLabel = subtask.status === 2
        ? "Выполнена"
        : subtask.status === 1
        ? "В работе"
        : "Ожидает"

    return (
        <div className={`subtask-element priority-${subtask.priority} status-${subtask.status}`}>
            <div className="subtask-front">
                <div className="subtask-info">
                    <h5 className="subtask-title">{subtask.title}</h5>
                    <h5 className="subtask-worker">{user?.username ?? "Не назначен"}</h5>
                </div>
            </div>
            <div className="subtask-back">
                <p className="subtask-description">{shortDescription}</p>
                <div className="subtask-meta">
                    <span className="subtask-status">{statusLabel}</span>
                    <span className="subtask-end">{formattedEndDate} {formattedEndTime}</span>
                </div>
                <div className="subtask-menu">
                    <More_Button 
                        className="dropdown-btn" 
                        onClick={(e) => {
                            e.stopPropagation()
                            showDropdownMenu(!dropdownMenu)
                            setTransferMode(false)
                        }}
                    />
                    <AnimatePresence>
                        {dropdownMenu &&
                            <motion.ul 
                                initial={{opacity: 0, x: 100}}
                                animate={{opacity: 1, x: 0}}
                                exit={{opacity: 0, x: 100}}
                                className="dropdown_menu"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {subtask.status === 0 && (
                                    <li className="list-element" onClick={handleStart}>
                                        Начать
                                    </li>
                                )}
                                {subtask.status === 1 && (
                                    <li className="list-element" onClick={handleComplete}>
                                        Выполнить
                                    </li>
                                )}
                                <li className="list-element" onClick={handleTransferClick}>
                                    Передать
                                </li>
                                <li className="list-element" onClick={handleDelete}>
                                    Удалить
                                </li>
                                {transferMode && (
                                    <li className="list-element transfer-select">
                                        <Select
                                            options={users}
                                            placeholder="Исполнитель"
                                            onChange={handleTransfer}
                                            isDisabled={isUpdating}
                                            menuPortalTarget={document.body}
                                            styles={{
                                                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                                control: (base) => ({
                                                    ...base,
                                                    minHeight: 32,
                                                    fontSize: "0.85rem",
                                                }),
                                            }}
                                        />
                                    </li>
                                )}
                            </motion.ul>
                        }
                    </AnimatePresence>
                </div>
            </div>
        </div>
    )

}

export default SubtaskElement
