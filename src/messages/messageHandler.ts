import { CommandHandler } from "./commandHandler.ts";
import { sendMessage } from "./sendMessage.ts";

export async function handleMessage(socket: any, message: any, now: any) {
    const chatId = message.key?.remoteJid

    if (!chatId || !message.message) {
        return
    }

    const text = message.message.conversation
        ?? message.message.extendedTextMessage?.text

    const isChannel = chatId.endsWith('@newsletter')
    const BOT_MARKER = '\u200B\u2060\u200C\u200D\u2063'

    if (text?.startsWith(BOT_MARKER)) {
        return
    }

    // Channel pathway: fromMe may be false.
    if (isChannel) {
        if (text?.startsWith('> .')) {
            console.log('Channel command detected')

            await socket.sendMessage(chatId, {
                text: BOT_MARKER + 'Testing channel response!',
            },
            )
        }

        return
    }

    // Regular chat pathway: only accept our own messages.
    if (!message.key?.fromMe) {
        return
    }

    if (text?.startsWith('.')) {
        const reply = CommandHandler(text)

        await sendMessage({
            chatId,
            reply,
            socket,
            BOT_MARKER,
            message,
            now,
        })
    }
}