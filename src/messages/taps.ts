// A tapped button answers in a message shape that carries no text. Dig the id
// out of whichever shape arrived and hand it back as if it were typed, so a tap
// and a keystroke run the exact same command path.
export function readTapId(content: any): string | null {
    const interactive = content?.interactiveResponseMessage

    if (interactive) {
        const raw = interactive.nativeFlowResponseMessage?.paramsJson

        if (typeof raw === 'string') {
            try {
                const parsed = JSON.parse(raw)
                if (typeof parsed?.id === 'string') {
                    return parsed.id
                }
            } catch {
                console.error('A button reply was not valid JSON.', raw.slice(0, 80))
            }
        }

        const body = interactive.body?.text
        if (typeof body === 'string' && body.startsWith('.')) {
            return body
        }
    }

    const template = content?.templateButtonReplyMessage
    if (typeof template?.selectedId === 'string') {
        return template.selectedId
    }

    const legacy = content?.buttonsResponseMessage
    if (typeof legacy?.selectedButtonId === 'string') {
        return legacy.selectedButtonId
    }

    return null
}
