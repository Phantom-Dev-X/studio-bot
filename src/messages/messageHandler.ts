import { runCommand } from "./commandHandler.ts";
import { sendMessage } from "./sendMessage.ts";
import { continueSudo } from "../modules/employees/employee.commands.ts";

export async function handleMessage(
    socket: any,
    message: any,
    now: number,
    session: any,
) {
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

    // Not a dot command: it might be an answer to a question the bot asked.
    // Not a dot command: it might be an answer to a question the bot asked.
    if (!text?.startsWith('.')) {
        // Receipts, reactions and protocol messages have no text. Never an answer.
        if (!text) {
            return
        }

        const answer = session ? await continueSudo(text, session) : null

        if (answer) {
            await sendMessage({ chatId, reply: answer, socket, BOT_MARKER, message, now })
        }

        return
    }

    // Any real command cancels an open question.
    if (session?.pendingSetup) {
        delete session.pendingSetup
    }
    // Fail closed: a command is meaningless without a seller identity, so a
    // session that was not loaded from bot_private.sessions never reaches a query.
    if (!session?.sellerId) {
        console.error('Refusing to run a command without a seller identity.')
        return
    }
    // Commands may need to talk back later (timeouts), so keep the way home.
    session.socket = socket
    session.chatId = chatId
    let reply: string

    try {
        reply = await runCommand(text, session)
    } catch (error) {
        // Log the real error for the developer, send a safe message to WhatsApp.
        console.error('Command failed:', error)
        reply = 'Something went wrong while running that command. Please try again.'
    }

    await sendMessage({
        chatId,
        reply,
        socket,
        BOT_MARKER,
        message,
        now,
    })
}
