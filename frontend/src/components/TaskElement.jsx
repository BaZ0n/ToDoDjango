import React from "react";
import { truncateDescription } from "../utils/text";

function TaskElement({task}) {
    const formattedEndDate = new Date(task.end_at).toLocaleDateString("ru-Ru")
    const shortDescription = truncateDescription(task.description)

    return (
        <div className={`task-element priority-${task.priority}`}>
            <div className="task-front">
                <p className="task-title"><strong>{task.title}</strong></p>
                <p className="task-date">{formattedEndDate}</p>
                <p className="task-hover-description">{shortDescription}</p>
            </div>
        </div>
    )
}

export default TaskElement;
