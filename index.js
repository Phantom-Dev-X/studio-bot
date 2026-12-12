import makeWASocket, { useMultiFileAuthState } from '@whiskeysockets/baileys'

async function startBot() {
    // Load saved login details, or prepare a folder for new ones.
    const { state, saveCreds } = await useMultiFileAuthState('auth_info')

    // Create the connection to WhatsApp.
    const socket = makeWASocket({
        auth: state,
    })

    // Save updated login details whenever WhatsApp changes them.
    socket.ev.on('creds.update', saveCreds)

    // Listen for changes to the connection.
    socket.ev.on('connection.update', (update) => {
        const { connection, qr } = update

        if (qr) {
            console.log('WhatsApp sent us a QR code! We will set up login next.')
        }

        if (connection === 'open') {
            console.log('Bot connected to WhatsApp!')
        }

        if (connection === 'close') {
            console.log('Connection closed.')
        }
    })
}

startBot().catch(console.error)