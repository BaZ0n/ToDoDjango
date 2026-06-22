export const truncateDescription = (text, maxLength = 50) => {
    if (!text?.trim()) return "Нет описания"
    const trimmed = text.trim()
    if (trimmed.length <= maxLength) return trimmed
    return `${trimmed.slice(0, maxLength).trimEnd()}…`
}
