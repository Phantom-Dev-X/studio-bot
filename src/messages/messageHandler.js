export async function handleMessage(socket, message) {


    console.log("received msg")

    const chatId = message.key?.remoteJid

    // Ignore messages without a usable chat ID or message content.
    if (!chatId || !message.message) {
        return
    }
    const text = message.message.conversation
        ?? message.message.extendedTextMessage?.text
    console.log(text)

    if (text?.startsWith('.')) {
        await socket.sendMessage(chatId, {
            text: 'Hey! I received your message starting with a dot.',
        })
    }
    // Don't reply to messages sent by the bot's own account.
    if (message.key.fromMe) {
        return
    }

    // For our first test, respond only to individual chats.
    const isIndividualChat =
        chatId.endsWith('@s.whatsapp.net') || chatId.endsWith('@lid')

    if (!isIndividualChat) {
        return
    }

    await socket.sendMessage(chatId, {
        text: 'Hey! I received your message.',
    })
}