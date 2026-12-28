// The pairing welcome. HIS words — do not edit the wording without asking.
//
// Length: WhatsApp does not reject a long body here. Past roughly 700-900
// characters or 24 lines the receiving client folds the text behind its own
// "Read more" button; the full text is delivered either way. The 1024 figure
// people quote is the Business Cloud API cap on an interactive body, and this
// bot does not use the Cloud API — it speaks the WhatsApp Web protocol over
// Baileys, which has no composer to validate against.
//
// Asterisks: a line may begin with * and still be bold. WhatsApp only treats a
// leading * as a bullet when a space follows it ("* item"), and none of the
// lines below do that. Do not add invisible characters in front of a line to
// "protect" it — that is what silently killed the bold in c7ffc7d.
//
// Backticks and ${ are absent on purpose: both are escaped in a template
// literal, and escaping them changes what the seller sees.

export const WELCOME_BODY = `✧ *ᴡᴇʟᴄᴏᴍᴇ ᴛᴏ sᴛᴜᴅɪᴏ ɪɴᴅᴇx* ✧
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
    `

// The two link buttons on the card. They open inside WhatsApp's in-app
// browser on Android and in the in-app Safari sheet on iOS. The phone decides;
// code cannot force it, so the pages they open must be readable on a phone.
export const LINK_BUTTON_TEXT = {
    storefront: 'My StoreFront',
    dashboard: 'Open Dashboard',
} as const
