// Extract readable text from common message types, including wrapped messages.
export function getMessageText(message) {
    let content = message.message

    for (let depth = 0; depth < 4 && content; depth++) {
        const nested = content.ephemeralMessage?.message
            ?? content.viewOnceMessage?.message
            ?? content.viewOnceMessageV2?.message
            ?? content.viewOnceMessageV2Extension?.message
            ?? content.documentWithCaptionMessage?.message
        if (!nested) break
        content = nested
    }

    const text = content?.conversation
        ?? content?.extendedTextMessage?.text
        ?? content?.imageMessage?.caption
        ?? content?.videoMessage?.caption
        ?? content?.documentMessage?.caption

    return typeof text === 'string' ? text : undefined
}

export async function handleMessage(socket, message) {
    const chatId = message.key?.remoteJid

    if (!chatId || !message.message) {
        return { outcome: 'ignored', reason: 'missing-chat-or-content' }
    }

    // Support individual chats and groups, but not statuses or channels.
    const isSupportedChat = chatId.endsWith('@s.whatsapp.net')
        || chatId.endsWith('@lid')
        || chatId.endsWith('@g.us')

    if (!isSupportedChat) {
        return { outcome: 'ignored', reason: 'unsupported-chat' }
    }

    const text = getMessageText(message)
    if (!text?.startsWith('.')) {
        return { outcome: 'ignored', reason: 'not-a-dot-command' }
    }

    // A reply without a leading dot won't trigger this command handler again.
    await socket.sendMessage(chatId, {
        text: 'Hey! I received your message.',
    })

    // This means the send call resolved, not that it was delivered or read.
    return { outcome: 'send-accepted' }
}
