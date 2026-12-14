import { sendMessage } from "./sendMessage.ts";

export async function handleMessage(socket: any, message: any) {
    if (!message?.key?.fromMe) {
        return
    }
    const chatId = message.key?.remoteJid
    if (!chatId || !message.message) {
        return
    }
    const BOT_MARKER = '\u200B\u2060\u200C\u200D\u2063'
    const text = message.message.conversation
        ?? message.message.extendedTextMessage?.text;
    if (text?.startsWith(BOT_MARKER)) {
        console.log('skipped bot reply')
        return
    }
    console.log(text)
    let reply = "hello responded to msgs strting with a dot"
    if (text?.startsWith('.')) {
        await sendMessage({ chatId, reply, socket, BOT_MARKER })
    }

}