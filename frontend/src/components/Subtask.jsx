import { useEffect, useState } from "react"
import api from "../api"
import CreateSubtask from "./CreateSubtask"
import SubtaskElement from "./SubtaskElement"

function Subtask({task, onClose}) {

    const [createWindow, showCreateWindow] = useState(false)
    const [subtasks, setSubtasks] = useState([])

    useEffect(() => {
        getSubtasks()
    }, [task.id])

    const getSubtasks = () => {
        api
            .get(`/api/content/subtasks/?task_id=${task.id}`)
            .then((response) => response.data)
            .then((data) => {setSubtasks(data)})
            .catch((error) => alert(error))
    }

    return (
        <div className="subTaskContainer">
            <div className="subtask-header">
                <h1 className="title text-center">{task.title}</h1>
                <button
                    type="button"
                    className="closeTaskBTN"
                    onClick={onClose}
                    aria-label="Закрыть редактор"
                >
                    ×
                </button>
            </div>
            <div className="subtask-list">
                <hr style={{color: "white"}}></hr>
                <button className="createSubtask" onClick={() => showCreateWindow(true)}>Создать подзадачу</button>
                {createWindow && (
                    <CreateSubtask
                        task={task}
                        onClose={() => showCreateWindow(false)}
                        onCreated={getSubtasks}
                    />
                )}
                {subtasks.map((subtask) => (
                    <SubtaskElement
                        key={subtask.id}
                        subtask={subtask}
                        onUpdated={() => getSubtasks()}
                        onDeleted={() => getSubtasks()}
                    />
                ))}
            </div>
        </div>
    )
}

export default Subtask
