import { useEffect, useState } from "react";
import api from "../api";
import Select from "react-select"
import makeAnimated from 'react-select/animated';
import { AnimatePresence, motion } from "motion/react"
import DatePicker from "react-datepicker";

function TaskInfo({task, onTaskUpdated, onTaskAbandoned, onClose}) {

    const priority_options = [
        {value: 0, label: "Низкий"},
        {value: 1, label: "Средний"},
        {value: 2, label: "Высокий"}
    ]

    const dropdown_menu_show = {
        hidden: { opacity: 0 },
        visible: { 
            opacity: 1,
            y: -100
        }
    }

    const statusHeaderVariants = {
        hidden: { opacity: 0, y: -20, scale: 0.95 },
        visible: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 20, scale: 0.95 },
    }

    const animatedComponents = makeAnimated()
    const [dropdownMenu, showDropdownMenu] = useState(false)
    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [priority, setPriority] = useState(0)
    const [startDate, setStartDate] = useState(new Date())
    const [endDate, setEndDate] = useState(new Date())
    const [updatedAt, setUpdatedAt] = useState(new Date())
    const [status, setStatus] = useState(0)
    const [statusText, setStatusText] = useState("Подробно")
    const [isUpdating, setIsUpdating] = useState(false)

    const getStatusText = (statusValue) => {
        switch (statusValue) {
            case 0: return "В ожидании"
            case 1: return "В процессе"
            case 2: return "Завершён"
            case 3: return "В архиве"
            default: return "Подробно"
        }
    }

    const parseDate = (value) => value ? new Date(value) : new Date()

    useEffect(() => {
        setTitle(task.title)
        setDescription(task.description ?? "")
        setPriority(task.priority)
        setStartDate(parseDate(task.created_at))
        setEndDate(parseDate(task.end_at))
        setUpdatedAt(parseDate(task.updated_at ?? task.created_at))
        setStatus(task.status)
        setStatusText(getStatusText(task.status))
    }, [task])
    
    const handleDropdownMenu = () => {
        showDropdownMenu((prev) => !prev)
    }

    const patchTask = async (fields) => {
        if (isUpdating) {
            return null
        }

        setIsUpdating(true)
        try {
            const result = await api.patch(
                `/api/content/tasks/${task.id}/update_partial/`,
                fields
            )
            if (result.data.updated_at) {
                setUpdatedAt(parseDate(result.data.updated_at))
            }
            onTaskUpdated?.(result.data)
            return result.data
        } catch (error) {
            alert(error.response?.data?.detail ?? "Не удалось обновить задачу")
            return null
        } finally {
            setIsUpdating(false)
        }
    }

    const handleTitleBlur = async () => {
        const trimmed = title.trim()
        if (!trimmed || trimmed === task.title) {
            return
        }
        await patchTask({ title: trimmed })
    }

    const handleDescriptionBlur = async () => {
        const current = task.description ?? ""
        if (description === current) {
            return
        }
        await patchTask({ description })
    }

    const handleEndDateChange = async (date) => {
        setEndDate(date)
        if (parseDate(task.end_at).getTime() === date.getTime()) {
            return
        }
        await patchTask({ end_at: date })
    }

    const changeStatus = async (value) => {
        if (status === value || isUpdating) {
            return
        }

        setIsUpdating(true)
        try {
            const result = await api.patch(
                `/api/content/tasks/${task.id}/update_partial/`,
                { status: value }
            )
            showDropdownMenu(false)
            setStatus(value)
            setStatusText(getStatusText(value))
            if (result.data.updated_at) {
                setUpdatedAt(parseDate(result.data.updated_at))
            }
            onTaskUpdated?.(result.data)
        } catch (error) {
            alert(error.response?.data?.detail ?? "Не удалось обновить статус задачи")
        } finally {
            setIsUpdating(false)
        }
    }

    const abandonTask = async () => {
        if (isUpdating) {
            return
        }

        setIsUpdating(true)
        try {
            await api.delete(`/api/content/tasks/${task.id}/`)
            showDropdownMenu(false)
            onTaskAbandoned?.()
        } catch (error) {
            alert(error.response?.data?.detail ?? "Не удалось отказаться от задачи")
        } finally {
            setIsUpdating(false)
        }
    }

    const handlePriorityChange = async (option) => {
        const newPriority = option.value
        if (newPriority === priority || isUpdating) {
            return
        }

        setIsUpdating(true)
        try {
            const result = await api.patch(
                `/api/content/tasks/${task.id}/update_partial/`,
                { priority: newPriority }
            )
            setPriority(newPriority)
            if (result.data.updated_at) {
                setUpdatedAt(parseDate(result.data.updated_at))
            }
            onTaskUpdated?.(result.data)
        } catch (error) {
            alert(error.response?.data?.detail ?? "Не удалось изменить приоритет")
        } finally {
            setIsUpdating(false)
        }
    }

    const selectStyles = {
        control: (baseStyles) => ({
            ...baseStyles,
            borderRadius: "10px",
            backgroundColor: "transparent",
            color: "white",
            padding: "10px",
            fontSize: "large"
        }),
        input: (baseStyles) => ({
            ...baseStyles,
            color: "white",
        }),
        singleValue: (baseStyles, state) => ({
            ...baseStyles,
            color: state.data.value === 0
                ? "var(--low_priority-color)"
                : state.data.value === 1
                ? "var(--normal_priority-color)"
                : "var(--high_priority-color)",
        }),
        menu: (baseStyles) => ({
            ...baseStyles,
            backgroundColor: "var(--background-color)",
            borderRadius: "10px",
            zIndex: "3"
        }),
        option: (baseStyles, state) => ({
            ...baseStyles,
            color: state.data.value === 0
                ? "var(--low_priority-color)"
                : state.data.value === 1
                ? "var(--normal_priority-color)"
                : "var(--high_priority-color)",
            borderRadius: "10px",
            '&:active': {
                backgroundColor: state.data.value === 0
                    ? "var(--low_priority-color)"
                    : state.data.value === 1
                    ? "var(--normal_priority-color)"
                    : "var(--high_priority-color)",
            },
            '&:hover': {
                backgroundColor: "var(--gray)"
            }
        })
    }

    return (
        <div>
            <div className="head">
                <button
                    type="button"
                    className="closeTaskBTN"
                    onClick={onClose}
                    aria-label="Закрыть редактор"
                >
                    ×
                </button>
                <AnimatePresence mode="wait">
                    <motion.h1
                        key={status}
                        style={{ color: "white" }}
                        variants={statusHeaderVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        transition={{ duration: 0.35 }}
                    >
                        {statusText}
                    </motion.h1>
                </AnimatePresence>
            </div>
            <form className="task-form" onSubmit={(e) => e.preventDefault()}>
                <div className="form-element">
                    <input 
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onBlur={handleTitleBlur}
                        disabled={isUpdating}
                        className="form-input" />
                    <label className={title.length == 0 ? "label-input" : "filled-input"}>Заголовок</label>
                </div>
                <div className="form-element">
                    <textarea 
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        onBlur={handleDescriptionBlur}
                        disabled={isUpdating}
                    />
                    <label className={description.length == 0 ? "label-input" : "filled-input"}>Описание</label>
                </div>
                <div className="usersContainer form-element">
                    <Select 
                        components={animatedComponents}
                        options={priority_options}
                        value={priority_options.find((opt) => opt.value === priority)}
                        onChange={handlePriorityChange}
                        isDisabled={isUpdating}
                        styles={selectStyles}
                    />
                    <label className="filled-input">Приоритет</label>
                </div>
                <div className="startEndDateContainer">
                    <div className="dateContainer form-element">
                        <DatePicker 
                            className="form-input"
                            dateFormat={"dd.MM.yyyy HH:mm"}
                            timeFormat="HH:mm"
                            showTimeSelect
                            wrapperClassName="form-date"
                            selected={startDate}
                            disabled
                            readOnly
                        />
                        <label className="filled-input">Дата создания</label>
                    </div>
                    <div className="dateContainer form-element">
                        <DatePicker 
                            className="form-input"
                            dateFormat={"dd.MM.yyyy HH:mm"}
                            timeFormat="HH:mm"
                            showTimeSelect
                            wrapperClassName="form-date"
                            selected={endDate}
                            onChange={handleEndDateChange}
                            disabled={isUpdating}
                        />
                        <label className="filled-input">Дедлайн до</label>
                    </div>
                </div>
                <div className="dateContainer form-element updated-at-field">
                    <DatePicker 
                        className="form-input"
                        dateFormat={"dd.MM.yyyy HH:mm"}
                        timeFormat="HH:mm"
                        showTimeSelect
                        wrapperClassName="form-date"
                        selected={updatedAt}
                        disabled
                        readOnly
                    />
                    <label className="filled-input">Последнее изменение</label>
                </div>
            </form>
            <div className="dropdown-container">
                <div className="relativeCont">
                    <AnimatePresence>
                        { dropdownMenu ? 
                            <motion.ul
                                className="dropdown_menu"
                                initial="hidden"
                                animate="visible"
                                exit="hidden"
                                variants={dropdown_menu_show}
                                transition={{duration: 0.5}}
                            >   
                                {status === 0 
                                    ? <motion.li className="dropdown_menu-element" onClick={() => changeStatus(1)} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 }}>Начать выполнение</motion.li>
                                    : status !== 3 && <motion.li className="dropdown_menu-element" onClick={() => changeStatus(2)} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 }}>Выполнить</motion.li>
                                }
                                {status !== 3 
                                    ? <motion.li className="dropdown_menu-element" onClick={() => changeStatus(3)} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>В архив</motion.li>
                                    : <motion.li className="dropdown_menu-element" onClick={() => changeStatus(0)} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>Вернуть</motion.li>
                                }
                                
                                <motion.li className="dropdown_menu-element" onClick={abandonTask} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>Отказаться</motion.li>
                            </motion.ul>
                        : null}
                    </AnimatePresence>
                    <button className="dropdown_menu-button" onClick={handleDropdownMenu}><p>+</p></button>
                </div>
            </div>
        </div>
    )
}

export default TaskInfo
