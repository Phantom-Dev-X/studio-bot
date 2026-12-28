// The pairing welcome card. Edit these words only — nothing else in the
// codebase holds a copy of them.
//
// One hard limit shapes this file: a WhatsApp message carrying an image AND
// buttons holds at most 1024 characters. This body is ~712, so it fits with
// room to spare. If it ever needs to grow past 1024, it has to move out of the
// card and become its own message.

export const WELCOME_BODY = `✧ *ᴡᴇʟᴄᴏᴍᴇ ᴛᴏ sᴛᴜᴅɪᴏ ɪɴᴅᴇx* ✧
> ✧ ʏᴏᴜʀ ʙᴜsɪɴᴇss ᴊᴜsᴛ ɢᴏᴛ ᴀ ɴᴇᴡ ᴄᴏᴍᴘᴀɴɪᴏɴ! ✧

*ʜᴇʟʟᴏ!* ᴄᴏɴɢʀᴀᴛᴜʟᴀᴛɪᴏɴs ᴏɴ ᴄᴏɴɴᴇᴄᴛɪɴɢ ʏᴏᴜʀ ᴡʜᴀᴛsᴀᴘᴘ ᴛᴏ sᴛᴜᴅɪᴏ ɪɴᴅᴇx 😎

ɪ'ᴍ *ᴇᴠᴇɴᴛɪᴅᴇ ᴏᴍᴇɢᴀ*, ʏᴏᴜʀ ɪɴᴛᴇʟʟɪɢᴇɴᴛ ᴀɪ ʙᴜsɪɴᴇss ᴀssɪsᴛᴀɴᴛ — ʙᴜɪʟᴛ ᴛᴏ ʀᴜɴ ᴀʟᴏɴɢsɪᴅᴇ ʏᴏᴜ.

*✧ ʜᴇʀᴇ's ʜᴏᴡ ɪ ᴄᴀɴ ʜᴇʟᴘ* ✧

🛍️ *ᴘʀᴏᴅᴜᴄᴛ ᴍᴀɴᴀɢᴇᴍᴇɴᴛ*
ᴀᴅᴅ ᴘʀᴏᴅᴜᴄᴛs, ᴜᴘᴅᴀᴛᴇ ᴘʀɪᴄᴇs, ᴍᴀɴᴀɢᴇ ʏᴏᴜʀ ᴄᴀᴛᴀʟᴏɢᴜᴇ ʙʏ ᴍᴇssᴀɢᴇ.

💬 *ᴄᴜsᴛᴏᴍᴇʀ ᴀssɪsᴛᴀɴᴄᴇ*
ɪ ᴀɴsᴡᴇʀ ᴇɴǫᴜɪʀɪᴇs ᴀɴᴅ ɢɪᴠᴇ ᴄᴜsᴛᴏᴍᴇʀs ᴘʀᴏᴅᴜᴄᴛ ɪɴғᴏ.

📊 *ʙᴜsɪɴᴇss ɪɴsɪɢʜᴛs*
ᴀsᴋ ɪᴛ ᴡʜᴀᴛ's ʜᴀᴘᴘᴇɴɪɴɢ ɪɴ ʏᴏᴜʀ sᴛᴏʀᴇ.

✨ *ᴇᴠᴇʀʏᴅᴀʏ ᴀssɪsᴛᴀɴᴄᴇ*
ʀᴇᴘᴇᴛɪᴛɪᴠᴇ ᴡᴏʀᴋ, ᴏғғ ʏᴏᴜʀ ʜᴀɴᴅs.

*✦ ʟᴇᴛ's ɢᴇᴛ sᴛᴀʀᴛᴇᴅ! ✦*
ᴛᴀᴘ ᴀ ʙᴜᴛᴛᴏɴ ʙᴇʟᴏᴡ, ᴏʀ ᴛʏᴘᴇ \`.menu\` ғᴏʀ ᴇᴠᴇʀʏᴛʜɪɴɢ ɪ ᴄᴀɴ ᴅᴏ.

sᴛᴜᴅɪᴏ ɪɴᴅᴇx × ᴇᴠᴇɴᴛɪᴅᴇ ᴏᴍᴇɢᴀ
_sᴍᴀʀᴛᴇʀ ᴛᴏᴏʟs. ɢʀᴇᴀᴛᴇʀ ᴘᴏssɪʙɪʟɪᴛɪᴇs._`

// The two link buttons. They open inside WhatsApp's in-app browser, so the
// page behind them has to be mobile-first.
export const LINK_BUTTON_TEXT = {
    storefront: 'My StoreFront',
    dashboard: 'Open Dashboard',
}
