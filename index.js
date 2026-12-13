import { promptPhoneNumber } from './src/cli/prompt.js'
import { startSession } from './src/sessions/sessionManager.js'

async function main() {
    const sessionId = process.env.TEST_SESSION_ID

    if (!sessionId) {
        throw new Error('TEST_SESSION_ID is missing from .env')
    }

    const phoneNumber = await promptPhoneNumber()

    await startSession(sessionId, {
        phoneNumber,

        onCode: (code) => {
            console.log('Enter this pairing code in WhatsApp:', code)
        },

        onError: () => {
            console.error('Could not request a pairing code.')
        },
    })
}

main().catch((error) => {
    console.error('Could not start the test session:', error.message)
    process.exitCode = 1
})