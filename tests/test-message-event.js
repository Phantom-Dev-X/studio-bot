import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { attachSessionEvents } from '../src/sessions/sessionEvents.js'

const sentMessages = []

const socket = {
    ev: new EventEmitter(),

    async sendMessage(chatId, content) {
        sentMessages.push({ chatId, content })
    },
}

// The session now carries a seller identity, the way prepareSession() builds it.
const session = {
    id: 'test-session',
    status: 'ready',
    sellerId: '00000000-0000-0000-0000-000000000001',
    role: 'primary',
    permissions: [],
    authorizationStatus: 'active',
}

attachSessionEvents(socket, session)

function makeMessage(text, fromMe) {
    return {
        key: {
            remoteJid: '1234567890@s.whatsapp.net',
            fromMe,
        },
        message: {
            conversation: text,
        },
    }
}

// 1. Our own dot command is answered.
socket.ev.emit('messages.upsert', {
    type: 'notify',
    messages: [makeMessage('.ping', true)],
})

// 2. A message from someone else is ignored.
socket.ev.emit('messages.upsert', {
    type: 'notify',
    messages: [makeMessage('.ping', false)],
})

// 3. History sync ("append") is ignored.
socket.ev.emit('messages.upsert', {
    type: 'append',
    messages: [makeMessage('.ping', true)],
})

// handleMessage is async, so let the event loop drain before asserting.
await new Promise((resolve) => setTimeout(resolve, 100))

assert.equal(
    sentMessages.length,
    1,
    'only the notify + fromMe message should be answered',
)

assert.match(sentMessages[0].content.text, /pong/)

console.log('Message event test passed! ✅')
