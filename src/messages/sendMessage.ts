



export async function sendMessage({ chatId, text, socket, BOT_MARKER = '\u200B\u2060\u200C\u200D\u2063' }: any) {

    function injectBotMarkers({ text, BOT_MARKER }: any) {
        let finishedMessage = BOT_MARKER + text.toString()
        return finishedMessage
    }
    await socket.sendMessage(chatId, {
        text: injectBotMarkers({ text, BOT_MARKER }),
    })
}