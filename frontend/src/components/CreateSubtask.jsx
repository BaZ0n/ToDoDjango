import { useEffect, useState } from "react"
import Datepicker, { registerLocale } from "react-datepicker"
import api from "../api";
import Select from 'react-select'
import makeAnimated from 'react-select/animated'
import LoadingIndicator from "./LoadingIndicator"
import "react-datepicker/dist/react-datepicker.css"
import ru from 'date-fns/locale/ru'

registerLocale('ru', ru)

function CreateSubtask ({task, onClose, onCreated}) {
    
    const animatedComponents = makeAnimated()

    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [priority, setPriority] = useState(0)
    const [users, setUsers] = useState([])
    const [worker, setWorker] = useState(null)
    const [endDate, setEndDate] = useState(new Date())
    const [isLoading, setLoading] = useState(false)

    const handleChangePriority = (e) => {
        setPriority(Number(e.target.value))
    }

    const handleDateChanged = (e) => {
        setEndDate(e)
    }
    
    const handleSelectChange = (selectedUser) => {
        setWorker(selectedUser?.value ?? null)
    }

    useEffect(() => {
        getUsers()
    }, [])

    const getUsers = async() => {
        api 
            .get("/api/users/")
            .then((result) => result.data)
            .then((data) => {
                const formattedUsers = data.map(user => ({
                    value: user.id,
                    label: user.username
                }))
                setUsers(formattedUsers)
            })
            .catch((error) => alert(error))
    }


    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            const payload = {
                title,
                description,
                priority,
                end_at: endDate,
                task: task.id,
            }
            if (worker) {
                payload.worker = worker
            }

            const result = await api.post("/api/content/subtasks/", payload)
            if (result.status === 201) {
                onCreated?.()
                onClose?.()
            } 
            else {
                alert("Error")
            }
        }
        catch(error) {
            alert(error.response?.data?.detail ?? "Не удалось создать подзадачу")
        }
        finally {
            setLoading(false)
        }
    }

    return (
        <div className="createTaskContainer">
            <form className="createTaskForm" onSubmit={handleSubmit}>
                <button
                    type="button"
                    className="closeCreateBTN"
                    onClick={onClose}
                    aria-label="Закрыть"
                >
                    ×
                </button>
                <h3 className="createTaskTitle">Создание подзадачи</h3>
                <div className="form-el">
                    <input
                        className="form-input"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                    />
                    <label className={title.length == 0 ? "input-label" : "input-filled"}>Заголовок</label>
                </div>
                <div className="form-el">
                    <textarea
                        className="form-input"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                    <label className={description.length == 0 ? "input-label" : "input-filled"}>Описание</label>
                </div>
                <div className="usersContainer form-el">
                    <Select
                        className="users-input"
                        classNamePrefix="user-select"
                        closeMenuOnSelect={true}
                        components={animatedComponents}
                        options={users}
                        isClearable
                        placeholder=""
                        onChange={handleSelectChange}
                        styles={{
                            control: (baseStyles, state) => ({
                                ...baseStyles,
                                border: "0",
                                boxShadow: "none",
                                borderRadius: "5px",
                                borderBottom: "solid 1px gray",
                                backgroundColor: state.isFocused ? "white" : "transperent",
                                outline: "none",
                                transition: "all .2s linear",   
                                '&:hover': {
                                    color: "gray"
                                },
                            }),
                            options: (baseStyles) => ({
                                ...baseStyles,
                                borderRadius: "10px",
                            }),
                        }}
                    />
                    <label className={worker ? "input-filled" : "input-label"}>Исполнитель (необязательно)</label>
                </div>
                <div className="deadLineContainer form-el">
                    <Datepicker
                        selected={endDate}
                        onSelect={(date) => setEndDate(date)}
                        onChange={handleDateChanged}
                        dateFormat={"dd.MM.yyyy HH:mm"}
                        timeFormat="HH:mm"
                        showTimeSelect
                        wrapperClassName="form-date"
                    />
                    <label className="datepicker-label">Дедлайн: </label>
                </div>
                <h5 style={{alignSelf: "center", margin: "10px 0"}}>Приоритет</h5>
                <div className="priorityCont">
                    <div className="radioCont">
                        <label style={{color: "var(--low_priority-color)"}}>Низкий</label>
                        <input 
                            className="input-radio"
                            type="radio"
                            name="group-priority"
                            style={{accentColor: "var(--low_priority-color)"}}  
                            value={0}
                            checked={priority === 0}
                            onChange={handleChangePriority}
                        />
                    </div>
                    <div className="radioCont">
                        <label style={{color: "var(--normal_priority-color)"}}>Средний</label>
                        <input
                            className="input-radio" 
                            type="radio"
                            name="group-priority"
                            style={{accentColor: "var(--normal_priority-color)"}}
                            value={1}
                            checked={priority === 1}
                            onChange={handleChangePriority}
                        />
                    </div>
                    <div className="radioCont">
                        <label style={{color: "var(--high_priority-color)"}}>Высокий</label>
                        <input 
                            className="input-radio"
                            type="radio"
                            name="group-priority"
                            style={{accentColor: "var(--high_priority-color)"}}
                            value={2}
                            checked={priority === 2}
                            onChange={handleChangePriority}
                        />
                    </div>
                </div>
                {isLoading && <LoadingIndicator />}
                <button className="form-button" type="submit">
                    Создать
                </button>
            </form>
            <div className="backgroundContainer" onClick={onClose}></div>
        </div>
    )
    
}

export default CreateSubtask
