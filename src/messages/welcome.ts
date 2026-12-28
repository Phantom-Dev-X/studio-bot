import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BOT, BOT_MARKER } from '../bot/identity.ts'
import {
    CONDENSED_WELCOME,
    CARD_BUTTONS,
    FULL_LETTER,
    SEND_FULL_LETTER,
} from '../bot/welcomeCopy.ts'

const here = path.dirname(fileURLToPath(import.meta.url))
const CARD_PATH = path.join(here, '..', '..', 'assets', 'brand', 'pairing-card.jpg')

// One card: the picture, the welcome, and three tappable commands. Everything
// optional is wrapped — a greeting must never make a finished pairing look
// broken.
export async function sendPairingWelcome(socket: any, chatId: string): Promise<void> {
    // The long letter is off by default. Turn SEND_FULL_LETTER on to send it
    // above the card as its own text message.
    if (SEND_FULL_LETTER) {
        try {
            await socket.sendMessage(chatId, { text: FULL_LETTER })
        } catch (error) {
            console.error('Full letter failed (continuing).', error)
        }
    }

    const media = fs.existsSync(CARD_PATH) ? fs.readFileSync(CARD_PATH) : undefined

    if (!media) {
        console.error('Pairing card missing:', CARD_PATH)
    }

    try {
        await socket.sendMessage(chatId, {
            replyButtons: {
                header: media
                    ? { image: media, title: BOT.name }
                    : { title: BOT.name },
                body: CONDENSED_WELCOME,
                footer: BOT.footer,
                buttons: CARD_BUTTONS,
            },
        })

        console.log('Pairing card sent.')
        return
    } catch (error) {
        console.error('Card with buttons failed, falling back.', error)
    }

    // Fallback: a phone or a Baileys build that will not draw the card still
    // gets the picture, the words, and the three commands as text.
    if (media) {
        await socket
            .sendMessage(chatId, { image: media })
            .catch((error: any) => console.error('Card image failed.', error))
    }

    const lines = CARD_BUTTONS.map((button) => `- ${button.text}  ${'`'}${button.id}${'`'}`).join('\n')

    await socket
        .sendMessage(chatId, { text: `${CONDENSED_WELCOME}\n\n${lines}` })
        .catch((error: any) => console.error('Fallback text failed too.', error))
}

// Kept for the tap path: the same welcome, without the picture, for chats where
// an interactive message is the wrong shape.
export async function sendWelcomeText(socket: any, chatId: string): Promise<void> {
    await socket.sendMessage(chatId, { text: BOT_MARKER + CONDENSED_WELCOME })
}
