import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BOT_MARKER, BOT } from '../bot/identity.ts'
import { PAIRING_WELCOME, PAIRING_CHOICES } from '../bot/welcomeCopy.ts'

const here = path.dirname(fileURLToPath(import.meta.url))
const CARD_PATH = path.join(here, '..', '..', 'assets', 'brand', 'pairing-card.jpg')

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// The card is the greeting, the text is the letter, the buttons are the door.
// Each step is wrapped: a greeting that fails must never make a successful
// pairing look broken.
export async function sendPairingWelcome(socket: any, chatId: string): Promise<void> {
    // One message: image header, short body, the brand, and three tappable
    // buttons. This is the shape WhatsApp draws as a card.
    const card = (media?: Buffer) => ({
        replyButtons: {
            header: media
                ? { image: media, title: '' }
                : { title: '' },
            body: BOT_MARKER + PAIRING_CHOICES.body,
            footer: BOT.footer,
            buttons: PAIRING_CHOICES.buttons,
        },
    })

    const media = fs.existsSync(CARD_PATH) ? fs.readFileSync(CARD_PATH) : undefined

    if (!media) {
        console.error('Pairing card missing:', CARD_PATH)
    }

    try {
        await socket.sendMessage(chatId, card(media))
    } catch (error) {
        // Buttons are an extra, not the message. If this phone or this Baileys
        // will not draw them, the picture and the same three commands still go.
        console.error('Card with buttons failed, falling back.', error)

        if (media) {
            await socket
                .sendMessage(chatId, { image: media })
                .catch((imageError: any) => console.error('Card image failed.', imageError))
        }

        const lines = PAIRING_CHOICES.buttons
            .map((button) => `- ${button.text}  ${'`'}${button.id}${'`'}`)
            .join('\n')

        await socket
            .sendMessage(chatId, {
                text: BOT_MARKER + `${PAIRING_CHOICES.body}\n\n${lines}`,
            })
            .catch((fallbackError: any) =>
                console.error('Fallback text failed too.', fallbackError),
            )
    }
}

