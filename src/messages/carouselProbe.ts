import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const IMAGE_PATH = path.join(here, '..', '..', 'assets', 'brand', 'pairing-card.jpg')

// A throwaway probe, not a feature. One question: does WhatsApp draw a carousel
// sent from a linked personal number through the web protocol? Native-flow cards
// are proven; carouselMessage is the most business-flavoured interactive type and
// the likeliest to be dropped without a word.
//
// Three cards, one reused image, real command ids on the buttons so a tap would
// work if anything renders. Delete this file once the question is answered.
export async function sendTestCarousel(socket: any, chatId: string): Promise<void> {
    const media = fs.existsSync(IMAGE_PATH) ? fs.readFileSync(IMAGE_PATH) : undefined

    if (!media) {
        console.error('Probe image missing:', IMAGE_PATH)
        return
    }

    const cards = [
        {
            header: { image: media, title: 'Products' },
            body: 'Add, price and edit what you sell.',
            buttons: [{ type: 'quick_reply', text: 'My products', id: '.listproducts' }],
        },
        {
            header: { image: media, title: 'Your team' },
            body: 'See who is connected to this store.',
            buttons: [{ type: 'quick_reply', text: 'My team', id: '.employees' }],
        },
        {
            header: { image: media, title: 'Your pages' },
            body: 'Shop and dashboard, both one tap away.',
            buttons: [{ type: 'quick_reply', text: 'Full menu', id: '.menu' }],
        },
    ]

    const started = Date.now()

    try {
        await socket.sendMessage(chatId, {
            interactive: {
                body: '⚡ Quick actions — probe',
                footer: 'Studio Index × Eventide Omega',
                carousel: { cards },
            },
        })

        // The milliseconds here are the interesting part: three images uploaded
        // before the message leaves. That is the real cost of a carousel.
        console.log('Carousel probe sent.', {
            ms: Date.now() - started,
            cards: cards.length,
            imageKb: Math.round(media.length / 1024),
        })
    } catch (error) {
        console.error('Carousel probe failed.', error)
    }
}
