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

export const PAIRING_WELCOME = protectLeadingAsterisks(`> deleted this msg`)

// Sent after the welcome, once the seller has read it.
export const PAIRING_CHOICES = {
    body: `✧ *ᴡᴇʟᴄᴏᴍᴇ ᴛᴏ sᴛᴜᴅɪᴏ ɪɴᴅᴇx* ✧
> ✧ ʏᴏᴜʀ ʙᴜsɪɴᴇss ᴊᴜsᴛ ɢᴏᴛ ᴀ ɴᴇᴡ ᴄᴏᴍᴘᴀɴɪᴏɴ! ✧

*ʜᴇʟʟᴏ!*, ᴄᴏɴɢʀᴀᴛᴜʟᴀᴛɪᴏɴs ᴏɴ sᴜᴄᴄᴇssғᴜʟʟʏ ᴄᴏɴɴᴇᴄᴛɪɴɢ ʏᴏᴜʀ ᴡʜᴀᴛsᴀᴘᴘ ᴛᴏ sᴛᴜᴅɪᴏ ɪɴᴅᴇx!😎

ɪ'ᴍ *ᴇᴠᴇɴᴛɪᴅᴇ ᴏᴍᴇɢᴀ*, ʏᴏᴜʀ ɪɴᴛᴇʟʟɪɢᴇɴᴛ ᴀɪ ʙᴜsɪɴᴇss ᴀssɪsᴛᴀɴᴛ, ʙᴜɪʟᴛ ᴛᴏ ᴡᴏʀᴋ ᴀʟᴏɴɢsɪᴅᴇ ʏᴏᴜ ᴀɴᴅ ᴍᴀᴋᴇ ᴍᴀɴᴀɢɪɴɢ ʏᴏᴜʀ ʙᴜsɪɴᴇss ᴇᴀsɪᴇʀ.

*✧ ʜᴇʀᴇ's ʜᴏᴡ ɪ ᴄᴀɴ ʜᴇʟᴘ*

🛍️ *ᴘʀᴏᴅᴜᴄᴛ ᴍᴀɴᴀɢᴇᴍᴇɴᴛ*
ᴀᴅᴅ ᴘʀᴏᴅᴜᴄᴛs, ᴜᴘᴅᴀᴛᴇ ᴘʀɪᴄᴇs, ᴇᴅɪᴛ ɪɴғᴏʀᴍᴀᴛɪᴏɴ ᴀɴᴅ ᴍᴀɴᴀɢᴇ ʏᴏᴜʀ ᴄᴀᴛᴀʟᴏɢᴜᴇ ᴛʜʀᴏᴜɢʜ sɪᴍᴘʟᴇ ᴍᴇssᴀɢᴇs.

💬 *ᴄᴜsᴛᴏᴍᴇʀ ᴀssɪsᴛᴀɴᴄᴇ*
ɪ'ʟʟ ʜᴇʟᴘ ᴀɴsᴡᴇʀ ᴇɴǫᴜɪʀɪᴇs ᴀɴᴅ ᴘʀᴏᴠɪᴅᴇ ᴘʀᴏᴅᴜᴄᴛ ɪɴғᴏʀᴍᴀᴛɪᴏɴ ᴛᴏ ᴄᴜsᴛᴏᴍᴇʀs ᴠɪsɪᴛɪɴɢ ʏᴏᴜʀ sᴛᴏʀᴇғʀᴏɴᴛ.

📊 *ʙᴜsɪɴᴇss ɪɴsɪɢʜᴛs*
ɢᴇᴛ ᴜsᴇғᴜʟ ɪɴғᴏʀᴍᴀᴛɪᴏɴ ᴀʙᴏᴜᴛ ʏᴏᴜʀ sᴛᴏʀᴇ ᴀɴᴅ ᴜɴᴅᴇʀsᴛᴀɴᴅ ʏᴏᴜʀ ʙᴜsɪɴᴇss ᴀᴄᴛɪᴠɪᴛʏ.

✨ *ᴇᴠᴇʀʏᴅᴀʏ ᴀssɪsᴛᴀɴᴄᴇ*
ғʀᴏᴍ sᴛᴏʀᴇ ᴏᴘᴇʀᴀᴛɪᴏɴs ᴛᴏ ʀᴏᴜᴛɪɴᴇ ᴛᴀsᴋs, ɪ'ᴍ ʜᴇʀᴇ ᴛᴏ ᴛᴀᴋᴇ ʀᴇᴘᴇᴛɪᴛɪᴠᴇ ᴡᴏʀᴋ ᴏғғ ʏᴏᴜʀ ʜᴀɴᴅs.

✧ ᴘᴏᴡᴇʀᴇᴅ ʙʏ *sᴛᴜᴅɪᴏ ɪɴᴅᴇx*

ʏᴏᴜʀ sᴛᴏʀᴇғʀᴏɴᴛ ɪs ʏᴏᴜʀ ᴅɪɢɪᴛᴀʟ sᴘᴀᴄᴇ. ʏᴏᴜʀ ᴅᴀsʜʙᴏᴀʀᴅ ɪs ʏᴏᴜʀ ᴄᴏɴᴛʀᴏʟ ᴄᴇɴᴛʀᴇ. ᴀɴᴅ ɪ'ʟʟ ʙᴇ ʀɪɢʜᴛ ʜᴇʀᴇ ᴏɴ ᴡʜᴀᴛsᴀᴘᴘ ᴡʜᴇɴᴇᴠᴇʀ ʏᴏᴜ ɴᴇᴇᴅ ᴀssɪsᴛᴀɴᴄᴇ.

*✦ ʟᴇᴛ's ɢᴇᴛ sᴛᴀʀᴛᴇᴅ! ✦*

ᴇxᴘʟᴏʀᴇ ʏᴏᴜʀ sᴛᴏʀᴇ ᴀɴᴅ ᴅᴀsʜʙᴏᴀʀᴅ ᴜsɪɴɢ ᴛʜᴇ ʙᴜᴛᴛᴏɴs ʙᴇʟᴏᴡ. ᴡʜᴇɴᴇᴠᴇʀ ʏᴏᴜ ɴᴇᴇᴅ ʜᴇʟᴘ, ᴊᴜsᴛ sᴇɴᴅ ᴍᴇ ᴀ ᴍᴇssᴀɢᴇ.

ɪ'ᴍ ᴇᴠᴇɴᴛɪᴅᴇ ᴏᴍᴇɢᴀ.
_ʏᴏᴜʀ ʙᴜsɪɴᴇss ᴀssɪsᴛᴀɴᴛ. ʏᴏᴜʀ ᴏᴘᴇʀᴀᴛɪᴏɴᴀʟ ᴄᴏᴍᴘᴀɴɪᴏɴ. ᴀ sᴍᴀʀᴛᴇʀ ᴡᴀʏ ᴛᴏ ᴍᴀɴᴀɢᴇ ʏᴏᴜʀ ʙᴜsɪɴᴇss._

sᴛᴜᴅɪᴏ ɪɴᴅᴇx × ᴇᴠᴇɴᴛɪᴅᴇ ᴏᴍᴇɢᴀ
_sᴍᴀʀᴛᴇʀ ᴛᴏᴏʟs. ɢʀᴇᴀᴛᴇʀ ᴘᴏssɪʙɪʟɪᴛɪᴇs._
    `,
    buttons: [
        { id: '.dashboard', text: 'Open Dashboard' },
        { id: '.store', text: 'My StoreFront' },
        { id: '.menu', text: 'Open Menu' },
    ],
}
