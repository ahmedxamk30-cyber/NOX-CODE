'use strict'
/*
▛▀▀〔 🔘 3buttons.js〕▀▀▜

 ➤ name : 3buttons.js
 ➤ الوظيفه: رسالة واحدة فيها ٣ أزرار جنب بعض
   │ .3buttons <العنوان> | <زر1> | <زر2> | <زر3>
   │ مثال: .3buttons عايز إيه؟ | شحن | متابعة | دعم
   │
   │ لما العميل يدوس زرار، البوت بيستقبل نص الزرار نفسه، فتقدر ترد عليه بأمر عادي.
   │ ملاحظة: دعم الأزرار بيختلف حسب نسخة Baileys والواتساب. لو الأزرار مش مدعومة
   │ في نسختك، البلجن بيبعت نفس الرسالة كنص مرقّم بدل ما يقع.

 👑 by : NØX

 📢 Channel :
 https://whatsapp.com/channel/0029Vb9frB66WaKpWEnUMF2h

 💻 Code :
 https://github.com/ahmedxamk30-cyber/NOX-CODE

▙▄▄〔 ⚡ 〕▄▄▟
*/

const bodyOf = (msg) =>
    msg?.message?.conversation ||
    msg?.message?.extendedTextMessage?.text ||
    msg?.message?.imageMessage?.caption ||
    ''

const argsOf = (msg) => bodyOf(msg).trim().split(/\s+/).slice(1)

const send = (sock, chat, text, msg) =>
    sock.sendMessage(chat, { text }, { quoted: msg })

module.exports = {
    command: '3buttons',
    description: 'رسالة فيها ٣ أزرار',
    usage: '.3buttons <العنوان> | <زر1> | <زر2> | <زر3>',
    category: 'tools',

    async execute(sock, msg) {
        const chat = msg.key.remoteJid
        const raw = argsOf(msg).join(' ')

        try {
            if (!raw) {
                return send(
                    sock,
                    chat,
                    'الاستخدام:\n.3buttons <العنوان> | <زر1> | <زر2> | <زر3>\n' +
                        'مثال: .3buttons عايز إيه؟ | شحن | متابعة | دعم',
                    msg
                )
            }

            const parts = raw.split('|').map((part) => part.trim()).filter(Boolean)
            const title = parts[0] || 'اختر من الأزرار'
            const labels = parts.slice(1, 4)

            if (labels.length !== 3) {
                return send(
                    sock,
                    chat,
                    'محتاج ٣ أزرار بالظبط، وبينهم علامة |\n' +
                        'مثال: .3buttons العنوان | زر1 | زر2 | زر3',
                    msg
                )
            }

            const buttons = labels.map((label, index) => ({
                buttonId: 'nox-3b-' + (index + 1),
                buttonText: { displayText: label },
                type: 1
            }))

            try {
                return await sock.sendMessage(
                    chat,
                    {
                        text: title,
                        footer: 'NØX',
                        buttons,
                        headerType: 1
                    },
                    { quoted: msg }
                )
            } catch (error) {
                // نسخة Baileys مش بتدعم الأزرار — بنبعت نص عادي بدالها
                console.error('NOX 3BUTTONS FALLBACK:', error.message || error)

                const fallback = labels
                    .map((label, index) => (index + 1) + ') ' + label)
                    .join('\n')

                return send(sock, chat, title + '\n\n' + fallback, msg)
            }
        } catch (error) {
            console.error('NOX 3BUTTONS ERROR:', error)

            return send(
                sock,
                chat,
                '❌ مقدرتش أبعت الأزرار: ' + (error.message || error),
                msg
            )
        }
    }
}
