import { runCommand } from "./commandHandler.ts";
import { sendMessage } from "./sendMessage.ts";
import { continueSudo } from "../modules/employees/employee.commands.ts";
import { readTapId } from "./taps.ts";
import { sendPairingWelcome } from "./welcome.ts";
import { sendTestCarousel } from "./carouselProbe.ts";
import { isAiPaused } from "../modules/stores/store.status.ts";

const BOT_MARKER = '\u200B\u2060\u200C\u200D\u2063'

export async function handleMessage(
    socket: any,
    message: any,
    now: number,
    session: any,
) {
    const chatId = message.key?.remoteJid
    const fromMe = Boolean(message.key?.fromMe)

    if (!chatId || !message.message) {
        console.log('[msg] dropped: no chat id or no body', { chatId, fromMe })
        return
    }

    // A tapped quick reply carries its id where text would be. Feeding that id
    // in as the text means a tap runs exactly the same path as typing it.
    const tapped = readTapId(message.message)

    if (tapped) {
        console.log('[msg] button tap', { chatId, id: tapped })
    }

    const text = tapped
        ?? message.message.conversation
        ?? message.message.extendedTextMessage?.text

    const isChannel = chatId.endsWith('@newsletter')

    if (text?.startsWith(BOT_MARKER)) {
        console.log('[msg] dropped: our own reply came back')
        return
    }

    // Channel pathway: fromMe may be false.
    if (isChannel) {
        console.log('[msg] channel message', { chatId, fromMe, text: text?.slice(0, 60) })

        if (text?.startsWith('> .')) {
            console.log('Channel command detected')

            await socket.sendMessage(chatId, {
                text: BOT_MARKER + 'Testing channel response!',
            },
            )

        }

        return
    }

    // Someone else. The assistant is not built yet, but the pause switch is
    // real, so this is the place it is honoured — and the log proves it.
    if (!message.key?.fromMe) {
        const paused = session?.sellerId ? await isAiPaused(session.sellerId) : false

        console.log('[msg] customer message', {
            chatId,
            text: text?.slice(0, 60),
            ai: paused ? 'paused, staying silent' : 'would answer (assistant not built yet)',
        })

        return
    }

    // How to talk back, and where. Set before anything below can use them.
    session.socket = socket
    session.chatId = chatId

    // An open question puts this chat in answer mode: everything is an answer
    // to it, including commands, until answered, cancelled, or expired.
    if (session?.pendingSetup) {
        // Receipts, reactions and protocol messages carry no text. Never an answer.
        const answer = text ? await continueSudo(text, session) : null

        console.log('[msg] sudo answer', {
            text: text?.slice(0, 40),
            answered: Boolean(answer),
        })

        if (answer) {
            await sendMessage({ chatId, reply: answer, socket, BOT_MARKER, message, now })
        }

        return
    }

    if (!text?.startsWith('.')) {
        console.log('[msg] own message, not a command', {
            chatId,
            fromMe,
            text: text?.slice(0, 60),
        })
        return
    }

    // Fail closed: a command is meaningless without a seller identity, so a
    // session that was not loaded from bot_private.sessions never reaches a query.
    if (!session?.sellerId) {
        console.error('Refusing to run a command without a seller identity.')
        return
    }

    // A way to see the greeting again while the words are still being written.
    // Primary only: it is the owner's own message to read, not an employee tool.
    if ((text === '.testwlc' || text === '.welcome') && session.role === 'primary') {
        console.log('[msg] re-sending the pairing welcome', { chatId })
        await sendPairingWelcome(socket, chatId, session.sellerId)
        return
    }

    // Throwaway probe: does a carousel render at all from this number? Primary
    // only, and it sends nothing else, so it can be deleted in one commit.
    if (text === '.testcarousel' && session.role === 'primary') {
        console.log('[msg] carousel probe requested', { chatId })
        await sendTestCarousel(socket, chatId)
        return
    }

    console.log('[msg] command', { text, chatId, role: session.role })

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

    console.log('[msg] replied', { chatId })
}
