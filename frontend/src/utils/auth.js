import { ACCESS_TOKEN } from "../constants"

export function getCurrentUserId() {
    const token = localStorage.getItem(ACCESS_TOKEN)
    if (!token) {
        return null
    }

    try {
        const payload = JSON.parse(atob(token.split(".")[1]))
        return payload.user_id ?? null
    } catch {
        return null
    }
}
