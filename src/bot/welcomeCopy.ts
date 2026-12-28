// The pairing welcome, exactly as the seller wrote it. Edit this file to change
// the words; nothing else in the codebase holds a copy of them.

// WhatsApp makes the first character of a line meaningful: a line beginning
// with * is a bullet, not the opening of bold. These lines are meant to be bold,
// so each gets an invisible zero-width space in front and nothing else changes
// on the phone.
const ZWSP = '\u200B'

function protectLeadingAsterisks(text: string): string {
    return text
        .split('\n')
        .map((line) => (line.startsWith('*') ? ZWSP + line : line))
        .join('\n')
}

export const PAIRING_WELCOME = protectLeadingAsterisks(`✦━━━━━━━━━━━━━━━━━━━━✦
*WELCOME TO STUDIO INDEX*
*STUDIO INDEX × EVENTIDE OMEGA*
✦━━━━━━━━━━━━━━━━━━━━✦

🎉 *YOUR BUSINESS JUST GOT A NEW COMPANION!*

Hello! 👋

First, congratulations on successfully connecting your WhatsApp account to *Studio Index!*

Allow me to introduce myself.

*I'm Eventide Omega.*

Your intelligent AI business assistant, built to work alongside you, understand your business, and make everyday business management a whole lot easier.

I'm not just here to send automated replies. I'm here to help you manage your store, assist with your daily business activities, and take some of the repetitive work off your hands.

━━━━━━━━━━━━━━━━━━━━
✧ *WHAT CAN I HELP YOU WITH?* ✧
━━━━━━━━━━━━━━━━━━━━

🛍️ *01 — PRODUCT MANAGEMENT*

Need to add new products, update prices, change product information, or manage your catalogue? You can simply communicate your requests to me.

💬 *02 — CUSTOMER ASSISTANCE*

I'll help handle customer enquiries, provide relevant product information, and assist with conversations initiated through your Studio Index storefront.

📊 *03 — BUSINESS INSIGHTS*

Want to understand what's happening in your store? I can help you access available business information and make sense of your business activity.

✨ *04 — YOUR AI BUSINESS ASSISTANT*

From everyday store operations to getting things organised, I'm here to make managing your business more convenient.

━━━━━━━━━━━━━━━━━━━━
✧ *A LITTLE ABOUT OUR PARTNERSHIP* ✧
━━━━━━━━━━━━━━━━━━━━

I'm powered by *Studio Index*, a platform built to give independent businesses the digital tools they need to establish an online presence and operate more efficiently.

Together, we're making business management smarter, simpler, and more accessible.

Your storefront is your digital space. Your dashboard is your control centre. And I'll be right here on WhatsApp whenever you need assistance.

━━━━━━━━━━━━━━━━━━━━
✧ *LET'S GET STARTED!* ✧
━━━━━━━━━━━━━━━━━━━━

I'm excited to begin working with you.

You can explore your store and dashboard using the buttons below.

Remember, you don't have to figure everything out at once. Just send me a message whenever you need help.

*I'm Eventide Omega.*

*Your business assistant. Your operational companion. A smarter way to manage your business.*

━━━━━━━━━━━━━━━━━━━━
*STUDIO INDEX × EVENTIDE OMEGA*
*Smarter Tools. Greater Possibilities.*
━━━━━━━━━━━━━━━━━━━━`)

// Sent after the welcome, once the seller has read it.
export const PAIRING_CHOICES = {
    body: 'You are all set. Where would you like to start?',
    buttons: [
        { id: '.store', text: 'View my store' },
        { id: '.dashboard', text: 'View dashboard' },
        { id: '.menu', text: 'Open menu' },
    ],
}
