// NOTE: this file imports .ts modules, so it must be run with tsx:
//   pnpm exec tsx tests/test-message-handler.js
// It also needs STUDIO_INDEX_DATABASE_URL in the environment, because the command
// layer imports the product repository (which reads that variable when it loads).
import { handleMessage } from '../src/messages/messageHandler.ts'

const socket = {
    async sendMessage(chatId, content) {
        console.log('Would send to:', chatId)
        console.log('Message:', content.text)
    },
}

const session = {
    id: 'test-session',
    sellerId: '00000000-0000-0000-0000-000000000001',
    role: 'primary',
    permissions: [],
    authorizationStatus: 'active',
}

// Pretend we sent the command ourselves.
const message = {
    key: {
        remoteJid: '1234567890@s.whatsapp.net',
        fromMe: true,
    },
    message: {
        conversation: '.menu',
    },
}

await handleMessage(socket, message, Date.now(), session)

// Fail closed: the same command with no seller identity must send nothing.
let sentWithoutSession = false

const countingSocket = {
    async sendMessage() {
        sentWithoutSession = true
    },
}

await handleMessage(countingSocket, message, Date.now(), { id: 'no-seller' })

if (sentWithoutSession) {
    console.error('UNEXPECTED: a command ran without a seller identity.')
    process.exitCode = 1
} else {
    console.log('Command without a seller identity was refused. ✅')
}
