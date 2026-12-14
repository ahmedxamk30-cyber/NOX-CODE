/*
▛▀▀〔 👥 qubool.js〕▀▀▜

 ➤ name : qubool.js
 ➤ الوظيفه: قبول طلبات الانضمام للمجموعة
   │ .قبول <عدد>   - يقبل أول عدد من الطلبات المعلقة (مثال: .قبول 5)
   │ .قبول الكل    - يقبل كل الطلبات المعلقة
   │
   │ لازم البوت يكون مشرف في المجموعة، واللي بيكتب الأمر كمان مشرف.
   │ الكود ده جاي من أحمد (NØX) ومنطقه زي ما هو.

 👑 by : NØX

 📢 Channel :
 https://whatsapp.com/channel/0029Vb9frB66WaKpWEnUMF2h

 💻 Code :
 https://github.com/ahmedxamk30-cyber/NOX-CODE

▙▄▄〔 ⚡ 〕▄▄▟
*/

const normalize = jid => {
    if (!jid) return ''

    return jid.toString()
        .replace(/:\d+@/, '@')
        .replace(/@s\.whatsapp\.net|@lid|@g\.us/g, '')
        .replace(/\D/g, '')
}

const isParticipantAdmin = (participant, jid) => {
    if (!participant || !jid) return false

    const target = normalize(jid)

    const ids = [
        participant.id,
        participant.jid,
        participant.lid,
        participant.phoneNumber
    ]

    return ids.some(id => normalize(id) === target) &&
        (
            participant.admin === 'admin' ||
            participant.admin === 'superadmin'
        )
}

module.exports = {
    command: 'قبول',
    description: 'قبول طلبات الانضمام للمجموعة',
    usage: '.قبول <عدد|الكل>',
    category: 'group',

    async execute(sock, msg) {
        try {
            const chatId = msg.key.remoteJid

            if (!chatId?.endsWith('@g.us')) {
                return await sock.sendMessage(
                    chatId,
                    {
                        text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ ✘ هذا الأمر يعمل داخل
│ المجموعات فقط.
│
╰━━━━━━━━━━━━━━━━━━╯`
                    },
                    { quoted: msg }
                )
            }

            const sender =
                msg.key.participant ||
                msg.participant ||
                msg.key.remoteJid

            const body =
                msg.message?.conversation ||
                msg.message?.extendedTextMessage?.text ||
                ''

            const args = body.trim().split(/\s+/).slice(1)
            const input = String(args[0] || '').toLowerCase().trim()

            let metadata

            try {
                metadata = await sock.groupMetadata(chatId)
            } catch {
                return await sock.sendMessage(
                    chatId,
                    {
                        text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ ✘ تعذر جلب بيانات المجموعة.
│
╰━━━━━━━━━━━━━━━━━━╯`
                    },
                    { quoted: msg }
                )
            }

            const participants = metadata?.participants || []

            const senderAdmin = participants.some(p =>
                isParticipantAdmin(p, sender)
            )

            const botJid = sock.user?.id || sock.user?.jid

            const botAdmin = participants.some(p =>
                isParticipantAdmin(p, botJid)
            )

            if (!senderAdmin) {
                return await sock.sendMessage(
                    chatId,
                    {
                        text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ ✘ هذا الأمر للمشرفين فقط.
│
╰━━━━━━━━━━━━━━━━━━╯`
                    },
                    { quoted: msg }
                )
            }

            if (!botAdmin) {
                return await sock.sendMessage(
                    chatId,
                    {
                        text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ ⚠ البوت ليس مشرفًا.
│
│ قم بمنحه الإشراف ثم أعد
│ المحاولة.
│
╰━━━━━━━━━━━━━━━━━━╯`
                    },
                    { quoted: msg }
                )
            }

            let requests

            try {
                requests = await sock.groupRequestParticipantsList(chatId)
            } catch (error) {
                console.error('NOX ZRF REQUEST LIST ERROR:', error)

                return await sock.sendMessage(
                    chatId,
                    {
                        text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ ✘ تعذر جلب طلبات الانضمام.
│
╰━━━━━━━━━━━━━━━━━━╯`
                    },
                    { quoted: msg }
                )
            }

            if (!Array.isArray(requests) || requests.length === 0) {
                return await sock.sendMessage(
                    chatId,
                    {
                        text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ لا توجد طلبات انضمام
│ معلقة حاليًا.
│
╰━━━━━━━━━━━━━━━━━━╯`
                    },
                    { quoted: msg }
                )
            }

            let amount

            if (
                input === 'الكل' ||
                input === 'كل' ||
                input === 'all' ||
                input === '*'
            ) {
                amount = requests.length
            } else if (/^\d+$/.test(input)) {
                amount = Number(input)

                if (amount <= 0) {
                    return await sock.sendMessage(
                        chatId,
                        {
                            text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ ✘ العدد يجب أن يكون
│ أكبر من صفر.
│
│ مثال:
│ .قبول 5
│
╰━━━━━━━━━━━━━━━━━━╯`
                        },
                        { quoted: msg }
                    )
                }

                amount = Math.min(amount, requests.length)
            } else {
                return await sock.sendMessage(
                    chatId,
                    {
                        text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ 𝐉𝐎𝐈𝐍 𝐑𝐄𝐐𝐔𝐄𝐒𝐓𝐒
│
│ الطلبات المعلقة:
│ ${requests.length}
│
│ الاستخدام:
│ .قبول الكل
│ .قبول 5
│ .قبول 10
│
╰━━━━━━━━━━━━━━━━━━╯`
                    },
                    { quoted: msg }
                )
            }

            const selected = requests
                .slice(0, amount)
                .map(user =>
                    user.jid ||
                    user.id ||
                    user.phoneNumber ||
                    user.lid
                )
                .filter(Boolean)

            if (!selected.length) {
                return await sock.sendMessage(
                    chatId,
                    {
                        text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ ✘ لم يتم العثور على
│ أعضاء لقبولهم.
│
╰━━━━━━━━━━━━━━━━━━╯`
                    },
                    { quoted: msg }
                )
            }

            let result

            try {
                result = await sock.groupRequestParticipantsUpdate(
                    chatId,
                    selected,
                    'approve'
                )
            } catch (error) {
                console.error('NOX ZRF APPROVE ERROR:', error)

                return await sock.sendMessage(
                    chatId,
                    {
                        text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ ✘ فشل قبول الطلبات.
│
│ تأكد أن البوت مشرف.
│
╰━━━━━━━━━━━━━━━━━━╯`
                    },
                    { quoted: msg }
                )
            }

            let approved = selected.length

            if (Array.isArray(result)) {
                const successful = result.filter(x =>
                    String(x?.status) === '200' ||
                    String(x?.status) === '201'
                )

                if (successful.length) {
                    approved = successful.length
                }
            }

            const remaining = Math.max(
                requests.length - approved,
                0
            )

            return await sock.sendMessage(
                chatId,
                {
                    text: `╭━━━〔 𝐍𝐎𝐗 𝐙𝐑𝐅 〕━━━╮
│
│ ✓ تم قبول الطلبات بنجاح.
│
│ ─────────────────
│
│ المقبول : ${approved}
│ المتبقي : ${remaining}
│
│ 𝐖𝐈𝐋𝐋𝐈𝐀𝐌 𝐃𝐄𝐕
│
╰━━━━━━━━━━━━━━━━━━╯`
                },
                { quoted: msg }
            )

        } catch (error) {
            console.error('NOX ZRF APPROVE ERROR:', error)

            return await sock.sendMessage(
                msg.key.remoteJid,
                {
                    text: `❌ حدث خطأ:
${error.message || error}`
                },
                { quoted: msg }
            )
        }
    }
}
