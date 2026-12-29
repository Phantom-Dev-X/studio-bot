// The pairing welcome. HIS words, HIS layout — do not edit without asking.
//
// The frame is open on the right: every content line carries the left wall and
// only the caps carry the right corners, so a wrapped line cannot break the box.
// Phones wrap at roughly 30-40 characters; the art assumes nothing beyond that.
//
// Length: WhatsApp does not reject a long body here. Past roughly 700-900
// characters the receiving client folds it behind its own "Read more"; every
// word is still delivered. The 1024 figure belongs to the Business Cloud API,
// which this bot does not use — it speaks the WhatsApp Web protocol via Baileys.
//
// Asterisks: a line may open with * and still be bold. WhatsApp only reads a
// leading asterisk as a bullet when a space follows it. Do not put invisible
// characters in front of a line to "protect" it — that silently killed the bold
// in c7ffc7d and it is not coming back.

export const WELCOME_BODY = `┏━━━━━━━━━━━━━━━━━━┓
┃✦ 𝗪ᴇʟᴄᴏᴍᴇ ᴛᴏ sᴛᴜᴅɪᴏ ɪɴᴅᴇx ✦
┣━━━━━━━━━━━━━━━━━━┫
> 𝗬ᴏᴜʀ ʙᴜsɪɴᴇss ᴊᴜsᴛ ɢᴏᴛ ᴀ ɴᴇᴡ ᴄᴏᴍᴘᴀɴɪᴏɴ!
┃
┃     ʜᴇʟʟᴏ! 😉
┃
┃  ғɪʀsᴛ, ᴄᴏɴɢʀᴀᴛᴜʟᴀᴛɪᴏɴs ᴏɴ
┃  sᴜᴄᴄᴇssғᴜʟʟʏ ᴄᴏɴɴᴇᴄᴛɪɴɢ
┃  ʏᴏᴜʀ ᴡʜᴀᴛsᴀᴘᴘ ᴀᴄᴄᴏᴜɴᴛ
┃  ᴛᴏ sᴛᴜᴅɪᴏ ɪɴᴅᴇx!
┃
┃  ᴀʟʟᴏᴡ ᴍᴇ ᴛᴏ ɪɴᴛʀᴏᴅᴜᴄᴇ
┃  ᴍʏsᴇʟғ.
┃
┃  *ɪ'ᴍ ᴇᴠᴇɴᴛɪᴅᴇ ᴏᴍᴇɢᴀ.*
┃  ʏᴏᴜʀ ɪɴᴛᴇʟʟɪɢᴇɴᴛ ᴀɪ
┃  ʙᴜsɪɴᴇss ᴀssɪsᴛᴀɴᴛ, ʙᴜɪʟᴛ
┃  ᴛᴏ ᴡᴏʀᴋ ᴀʟᴏɴɢsɪᴅᴇ ʏᴏᴜ,
┃  ᴜɴᴅᴇʀsᴛᴀɴᴅ ʏᴏᴜʀ ʙᴜsɪɴᴇss,
┃  ᴀɴᴅ ᴍᴀᴋᴇ ᴇᴠᴇʀʏᴅᴀʏ
┃  ᴍᴀɴᴀɢᴇᴍᴇɴᴛ ᴇᴀsɪᴇʀ.
┃
┃  ɪ'ᴍ ɴᴏᴛ ᴊᴜsᴛ ʜᴇʀᴇ ᴛᴏ sᴇɴᴅ
┃  ᴀᴜᴛᴏᴍᴀᴛᴇᴅ ʀᴇᴘʟɪᴇs. ɪ'ᴍ
┃  ʜᴇʀᴇ ᴛᴏ ʜᴇʟᴘ ᴍᴀɴᴀɢᴇ
┃  ʏᴏᴜʀ sᴛᴏʀᴇ, ᴀssɪsᴛ ᴡɪᴛʜ
┃  ᴅᴀɪʟʏ ᴀᴄᴛɪᴠɪᴛɪᴇs, ᴀɴᴅ
┃  ᴛᴀᴋᴇ ʀᴇᴘᴇᴛɪᴛɪᴠᴇ ᴡᴏʀᴋ
┃  ᴏғғ ʏᴏᴜʀ ʜᴀɴᴅs.
┃
┣━━━━━━━━━━━━━━━━━┫
┃
┃  ✦ *𝗪ʜᴀᴛ ᴄᴀɴ ɪ ʜᴇʟᴘ ʏᴏᴜ ᴡɪᴛʜ?*
┃
┃ *01 — ᴘʀᴏᴅᴜᴄᴛ ᴍᴀɴᴀɢᴇᴍᴇɴᴛ*
┃  ɴᴇᴇᴅ ᴛᴏ ᴀᴅᴅ ᴘʀᴏᴅᴜᴄᴛs,
┃  ᴜᴘᴅᴀᴛᴇ ᴘʀɪᴄᴇs, ᴄʜᴀɴɢᴇ
┃  ɪɴғᴏʀᴍᴀᴛɪᴏɴ, ᴏʀ ᴍᴀɴᴀɢᴇ
┃  ʏᴏᴜʀ ᴄᴀᴛᴀʟᴏɢᴜᴇ? sɪᴍᴘʟʏ
┃  ᴛᴇʟʟ ᴍᴇ ᴡʜᴀᴛ ʏᴏᴜ ɴᴇᴇᴅ.
┃
┃ *02 — ᴄᴜsᴛᴏᴍᴇʀ ᴀssɪsᴛᴀɴᴄᴇ*
┃  ɪ'ʟʟ ʜᴇʟᴘ ʜᴀɴᴅʟᴇ ᴄᴜsᴛᴏᴍᴇʀ
┃  ᴇɴǫᴜɪʀɪᴇs, ᴘʀᴏᴠɪᴅᴇ
┃  ᴘʀᴏᴅᴜᴄᴛ ɪɴғᴏʀᴍᴀᴛɪᴏɴ, ᴀɴᴅ
┃  ᴀssɪsᴛ ᴡɪᴛʜ sᴛᴏʀᴇғʀᴏɴᴛ
┃  ᴄᴏɴᴠᴇʀsᴀᴛɪᴏɴs.
┃
┃ *03 — ʙᴜsɪɴᴇss ɪɴsɪɢʜᴛs*
┃  ᴡᴀɴᴛ ᴛᴏ ᴜɴᴅᴇʀsᴛᴀɴᴅ
┃  ᴡʜᴀᴛ's ʜᴀᴘᴘᴇɴɪɴɢ ɪɴ
┃  ʏᴏᴜʀ sᴛᴏʀᴇ? ɪ ᴄᴀɴ ʜᴇʟᴘ
┃  ʏᴏᴜ ᴀᴄᴄᴇss ᴀɴᴅ ᴜɴᴅᴇʀsᴛᴀɴᴅ
┃  ʏᴏᴜʀ ʙᴜsɪɴᴇss ᴀᴄᴛɪᴠɪᴛʏ.
┃
┃ *04 — ʏᴏᴜʀ ᴀɪ ʙᴜsɪɴᴇss ᴀssɪsᴛᴀɴᴛ*
┃   ғʀᴏᴍ ᴅᴀɪʟʏ sᴛᴏʀᴇ
┃  ᴏᴘᴇʀᴀᴛɪᴏɴs ᴛᴏ ɢᴇᴛᴛɪɴɢ
┃  ᴛʜɪɴɢs ᴏʀɢᴀɴɪsᴇᴅ, ɪ'ᴍ ʜᴇʀᴇ
┃  ᴛᴏ ᴍᴀᴋᴇ ᴍᴀɴᴀɢɪɴɢ ʏᴏᴜʀ
┃  ʙᴜsɪɴᴇss ᴍᴏʀᴇ ᴄᴏɴᴠᴇɴɪᴇɴᴛ.
┃  
┣━━━━━━━━━━━━━━━━━┫
┃
┃  ✦ *𝗔 ʟɪᴛᴛʟᴇ ᴀʙᴏᴜᴛ ᴏᴜʀ                   ┃      ᴘᴀʀᴛɴᴇʀsʜɪᴘ*
┃     
┃  ɪ'ᴍ ᴘᴏᴡᴇʀᴇᴅ ʙʏ *sᴛᴜᴅɪᴏ
┃  ɪɴᴅᴇx*, ᴀ ᴘʟᴀᴛғᴏʀᴍ ʙᴜɪʟᴛ
┃  ᴛᴏ ɢɪᴠᴇ ɪɴᴅᴇᴘᴇɴᴅᴇɴᴛ
┃  ʙᴜsɪɴᴇssᴇs ᴛʜᴇ ᴅɪɢɪᴛᴀʟ
┃  ᴛᴏᴏʟs ᴛʜᴇʏ ɴᴇᴇᴅ ᴛᴏ ᴇsᴛᴀʙʟɪsʜ
┃  ᴀɴ ᴏɴʟɪɴᴇ ᴘʀᴇsᴇɴᴄᴇ ᴀɴᴅ
┃  ᴏᴘᴇʀᴀᴛᴇ ᴇғғɪᴄɪᴇɴᴛʟʏ.
┃
┃  ᴛᴏɢᴇᴛʜᴇʀ, ᴡᴇ'ʀᴇ ᴍᴀᴋɪɴɢ
┃  ʙᴜsɪɴᴇss ᴍᴀɴᴀɢᴇᴍᴇɴᴛ
┃  sᴍᴀʀᴛᴇʀ, sɪᴍᴘʟᴇʀ, ᴀɴᴅ
┃  ᴍᴏʀᴇ ᴀᴄᴄᴇssɪʙʟᴇ.
┃
┃  ʏᴏᴜʀ sᴛᴏʀᴇғʀᴏɴᴛ ɪs ʏᴏᴜʀ
┃  ᴅɪɢɪᴛᴀʟ sᴘᴀᴄᴇ. ʏᴏᴜʀ
┃  ᴅᴀsʜʙᴏᴀʀᴅ ɪs ʏᴏᴜʀ
┃  ᴄᴏɴᴛʀᴏʟ ᴄᴇɴᴛʀᴇ. ᴀɴᴅ ɪ'ʟʟ
┃  ʙᴇ ʀɪɢʜᴛ ʜᴇʀᴇ ᴏɴ
┃  ᴡʜᴀᴛsᴀᴘᴘ ᴡʜᴇɴᴇᴠᴇʀ ʏᴏᴜ
┃  ɴᴇᴇᴅ ᴀssɪsᴛᴀɴᴄᴇ.
┃
┣━━━━━━━━━━━━━━━━━┫
┃
┃  ✦ *𝗟ᴇᴛ's ɢᴇᴛ sᴛᴀʀᴛᴇᴅ!*
┃
┃  ɪ'ᴍ ᴇxᴄɪᴛᴇᴅ ᴛᴏ ʙᴇɢɪɴ
┃  ᴡᴏʀᴋɪɴɢ ᴡɪᴛʜ ʏᴏᴜ.
┃
┃  ᴇxᴘʟᴏʀᴇ ʏᴏᴜʀ sᴛᴏʀᴇ ᴀɴᴅ
┃  ᴅᴀsʜʙᴏᴀʀᴅ ᴜsɪɴɢ ᴛʜᴇ
┃  ʙᴜᴛᴛᴏɴs ʙᴇʟᴏᴡ.
┃
┃  ʀᴇᴍᴇᴍʙᴇʀ, ʏᴏᴜ ᴅᴏɴ'ᴛ ʜᴀᴠᴇ
┃  ᴛᴏ ғɪɢᴜʀᴇ ᴇᴠᴇʀʏᴛʜɪɴɢ
┃  ᴏᴜᴛ ᴀᴛ ᴏɴᴄᴇ. ᴊᴜsᴛ sᴇɴᴅ
┃  ᴍᴇ ᴀ ᴍᴇssᴀɢᴇ ᴡʜᴇɴᴇᴠᴇʀ
┃  ʏᴏᴜ ɴᴇᴇᴅ ʜᴇʟᴘ.
┃
┃  *ɪ'ᴍ ᴇᴠᴇɴᴛɪᴅᴇ ᴏᴍᴇɢᴀ.*
┃  ʏᴏᴜʀ ʙᴜsɪɴᴇss ᴀssɪsᴛᴀɴᴛ.
┃  ʏᴏᴜʀ ᴏᴘᴇʀᴀᴛɪᴏɴᴀʟ
┃  ᴄᴏᴍᴘᴀɴɪᴏɴ. ᴀ sᴍᴀʀᴛᴇʀ ᴡᴀʏ
┃  ᴛᴏ ᴍᴀɴᴀɢᴇ ʏᴏᴜʀ ʙᴜsɪɴᴇss.
┃
┣━━━━━━━━━━━━━━━━━┫
┃  *sᴛᴜᴅɪᴏ ɪɴᴅᴇx × ᴇᴠᴇɴᴛɪᴅᴇ         ┃              ᴏᴍᴇɢᴀ*
┃  _sᴍᴀʀᴛᴇʀ ᴛᴏᴏʟs. ɢʀᴇᴀᴛᴇʀ_
┃      _ᴘᴏssɪʙɪʟɪᴛɪᴇs._
┗━━━━━━━━━━━━━━━━━┛
`

// The two link buttons on the card. They open inside WhatsApp's in-app browser
// on Android and in the in-app Safari sheet on iOS. The phone decides; code
// cannot force it, so the pages they open must be readable on a phone.
export const LINK_BUTTON_TEXT = {
    storefront: 'My StoreFront',
    dashboard: 'Open Dashboard',
} as const
