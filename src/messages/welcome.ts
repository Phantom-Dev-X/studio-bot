import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BOT } from '../bot/identity.ts'
import { WELCOME_BODY, LINK_BUTTON_TEXT } from '../bot/welcomeCopy.ts'
import { findStoreLinks } from '../modules/stores/store.links.ts'

const here = path.dirname(fileURLToPath(import.meta.url))
const CARD_PATH = path.join(here, '..', '..', 'assets', 'brand', 'pairing-card.jpg')

// What a button means to us: a label and a place to go.
interface LinkButton {
    text: string
    url: string
}

// What Baileys puts on the wire. A button with `name` + `buttonParamsJson` and
// no `type` field is passed through untouched, which is how we reach a
// parameter Baileys 7.3.1 does not know about yet (webview_interaction).
interface NativeFlowButton {
    name: 'cta_url'
    buttonParamsJson: string
}

// webview_interaction asks WhatsApp to open the page inside WhatsApp instead of
// handing it to the phone's browser. It is a request, not a command: WhatsApp
// decides, and it currently reserves in-app browsing for high-volume business
// numbers. Chrome remains the expected result on a personal number, and
// WhatsApp Web always opens a normal browser. The pages must therefore work in
// a plain browser first; the flag only changes where they *might* open.
export function toNativeFlowButton(button: LinkButton): NativeFlowButton {
    return {
        name: 'cta_url',
        buttonParamsJson: JSON.stringify({
            display_text: button.text,
            url: button.url,
            webview_interaction: true,
        }),
    }
}

// One message: the picture, the welcome, the brand, and up to two link buttons.
//
// Everything is wrapped. A greeting is a courtesy — it must never be able to
// make a pairing that already succeeded look broken.
export async function sendPairingWelcome(
    socket: any,
    chatId: string,
    sellerId: string,
): Promise<void> {
    const links = await findStoreLinks(sellerId).catch((error) => {
        console.error('Could not read the store links for the welcome.', error)
        return null
    })

    const buttons: LinkButton[] = []

    if (links?.storefront) {
        buttons.push({ text: LINK_BUTTON_TEXT.storefront, url: links.storefront })
    }

    if (links?.dashboard) {
        buttons.push({ text: LINK_BUTTON_TEXT.dashboard, url: links.dashboard })
    }

    const media = fs.existsSync(CARD_PATH) ? fs.readFileSync(CARD_PATH) : undefined

    if (!media) {
        console.error('Pairing card missing:', CARD_PATH)
    }

    // No links and no picture is not worth an interactive message: text alone,
    // with the URLs written out, is clearer than a card with nothing on it.
    if (media && buttons.length > 0) {
        try {
            await socket.sendMessage(chatId, {
                interactive: {
                    header: { image: media },
                    body: WELCOME_BODY,
                    footer: BOT.footer,
                    nativeFlow: { buttons: buttons.map(toNativeFlowButton) },
                },
            })

            console.log('Pairing card sent.', {
                sellerId,
                buttons: buttons.length,
                bodyChars: WELCOME_BODY.length,
                webview: true,
            })
            return
        } catch (error) {
            console.error('Card with link buttons failed, falling back.', error)
        }
    }

    // Fallback, still one message: the picture with the words as its caption,
    // and every URL spelled out so nothing is lost when buttons cannot draw.
    const written = buttons.map((button) => `${button.text}: ${button.url}`).join('\n')
    const caption = written ? `${WELCOME_BODY}\n\n${written}` : WELCOME_BODY

    if (media) {
        await socket
            .sendMessage(chatId, { image: media, caption })
            .catch((error: any) => console.error('Card image failed.', error))

        return
    }

    await socket
        .sendMessage(chatId, { text: caption })
        .catch((error: any) => console.error('Welcome text failed.', error))
}
