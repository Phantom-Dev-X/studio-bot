export async function handleMessage(socket, message) {
    const chatId = message.key?.remoteJid

    if (!chatId || !message.message) {
        return { outcome: 'ignored', reason: 'missing-chat-or-content' }
    }

    if (message.key.fromMe) {
        return { outcome: 'ignored', reason: 'sent-by-linked-account' }
    }

    const isIndividualChat =
        chatId.endsWith('@s.whatsapp.net') || chatId.endsWith('@lid')

    if (!isIndividualChat) {
        return { outcome: 'ignored', reason: 'not-an-individual-chat' }
    }

    await socket.sendMessage(chatId, {
        text: 'Hey! I received your message.',
    })

    // A resolved send means Baileys accepted the send call, not that the
    // recipient has received or read the message.
    return { outcome: 'send-accepted' }
}
