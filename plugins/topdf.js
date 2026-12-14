'use strict'
/*
▛▀▀〔 📄 topdf.js〕▀▀▜

 ➤ name : topdf.js
 ➤ الوظيفه: تجميع صور في ملف PDF واحد
   │ .topdf <اسم الملف>   - يبدأ جمع الصور، ابعت الصور واحدة واحدة، وبعدين .topdf done
   │ .topdf done          - يخلّص الجمع ويطلّع الـPDF
   │ .topdf cancel        - يلغي الجمع
   │ .topdf clear         - نفس الإلغاء
   │
   │ محتاج: npm install pdf-lib
   │ اختياري: لو الهاندلر بتاعك بينادي onMessage لكل رسالة، الصور هتتجمع أوتوماتيك.
   │           لو مش بينادي، ابعت الصور بأمر .topdf add وهي مردود عليها.

 👑 by : NØX

 📢 Channel :
 https://whatsapp.com/channel/0029Vb9frB66WaKpWEnUMF2h

 💻 Code :
 https://github.com/ahmedxamk30-cyber/NOX-CODE

▙▄▄〔 ⚡ 〕▄▄▟
*/

const { PDFDocument } = require('pdf-lib')

const MAX_IMAGES = 30
const MAX_TOTAL_BYTES = 40 * 1024 * 1024
const A4 = [595.28, 841.89]
const MARGIN = 24

const sessions = new Map()

const bodyOf = (msg) =>
    msg?.message?.conversation ||
    msg?.message?.extendedTextMessage?.text ||
    msg?.message?.imageMessage?.caption ||
    ''

const argsOf = (msg) => bodyOf(msg).trim().split(/\s+/).slice(1)

const directImage = (msg) => msg?.message?.imageMessage || null

const quotedImage = (msg) => {
    const info =
        msg?.message?.extendedTextMessage?.contextInfo ||
        msg?.message?.imageMessage?.contextInfo

    return info?.quotedMessage?.imageMessage || null
}

const send = (sock, chat, text, msg) =>
    sock.sendMessage(chat, { text }, { quoted: msg })

const cleanName = (value) => {
    const name = String(value || '')
        .replace(/\.pdf$/i, '')
        .replace(/[\\/:*?"<>|]/g, '')
        .trim()
        .slice(0, 60)

    return name || 'NOX'
}

async function downloadImage(sock, msg, image) {
    const { downloadMediaMessage } = require('@whiskeysockets/baileys')

    const target =
        image && image !== directImage(msg)
            ? { key: msg.key, message: { imageMessage: image } }
            : msg

    return downloadMediaMessage(
        target,
        'buffer',
        {},
        { logger: console, reuploadRequest: sock.updateMediaMessage }
    )
}

// يحوّل قائمة صور (Buffer) لملف PDF
async function buildPdf(images) {
    const pdf = await PDFDocument.create()

    for (const buffer of images) {
        let image

        if (buffer[0] === 0xff && buffer[1] === 0xd8) {
            image = await pdf.embedJpg(buffer)
        } else if (buffer.slice(1, 4).toString() === 'PNG') {
            image = await pdf.embedPng(buffer)
        } else {
            continue
        }

        const page = pdf.addPage(A4)
        const maxWidth = A4[0] - MARGIN * 2
        const maxHeight = A4[1] - MARGIN * 2
        const scale = Math.min(
            1,
            maxWidth / image.width,
            maxHeight / image.height
        )
        const width = image.width * scale
        const height = image.height * scale

        page.drawImage(image, {
            x: (A4[0] - width) / 2,
            y: (A4[1] - height) / 2,
            width,
            height
        })
    }

    return Buffer.from(await pdf.save())
}

const sessionInfo = (session) =>
    '📄 جمع الصور شغال على: ' +
    session.name +
    '.pdf\n' +
    'الصور اللي اتجمعت: ' +
    session.images.length +
    '/' +
    MAX_IMAGES +
    '\n' +
    'ابعت باقي الصور، ولما تخلص ابعت .topdf done'

module.exports = {
    command: 'topdf',
    description: 'تجميع صور في ملف PDF',
    usage: '.topdf <اسم الملف> | .topdf done | .topdf cancel',
    category: 'tools',

    // اختياري: نادِ الدالة دي من الهاندلر لكل رسالة فيها صورة
    async onMessage(sock, msg) {
        const chat = msg.key.remoteJid
        const session = sessions.get(chat)

        if (!session) return false

        const image = directImage(msg)

        if (!image) return false

        try {
            const buffer = await downloadImage(sock, msg, image)

            if (!buffer || !buffer.length) return false

            if (session.images.length >= MAX_IMAGES) {
                await send(
                    sock,
                    chat,
                    'وصلنا الحد الأقصى (' + MAX_IMAGES + ' صورة). ابعت .topdf done.',
                    msg
                )

                return true
            }

            if (session.bytes + buffer.length > MAX_TOTAL_BYTES) {
                await send(
                    sock,
                    chat,
                    'حجم الصور كبر أوي. ابعت .topdf done عشان أطلّع اللي اتجمع.',
                    msg
                )

                return true
            }

            session.images.push(buffer)
            session.bytes += buffer.length

            return true
        } catch (error) {
            console.error('NOX TOPDF COLLECT ERROR:', error)

            return false
        }
    },

    async execute(sock, msg) {
        const chat = msg.key.remoteJid
        const args = argsOf(msg)
        const action = (args[0] || '').toLowerCase()

        try {
            if (!action) {
                return send(
                    sock,
                    chat,
                    'الاستخدام:\n' +
                        '.topdf <اسم الملف>  ← يبدأ جمع الصور\n' +
                        '.topdf done         ← يطلّع الـPDF\n' +
                        '.topdf cancel       ← يلغي الجمع',
                    msg
                )
            }

            if (action === 'cancel' || action === 'clear' || action === 'الغاء') {
                const existed = sessions.delete(chat)

                return send(
                    sock,
                    chat,
                    existed ? 'تم إلغاء الجمع.' : 'مفيش جمع شغال أصلاً.',
                    msg
                )
            }

            if (action === 'done' || action === 'تم') {
                const session = sessions.get(chat)

                if (!session) {
                    return send(sock, chat, 'مفيش جمع شغال. ابدأ بـ .topdf <اسم الملف>', msg)
                }

                sessions.delete(chat)

                if (!session.images.length) {
                    return send(sock, chat, 'مفيش صور اتجمعت، مفيش حاجة أطلعها.', msg)
                }

                const pdf = await buildPdf(session.images)

                await sock.sendMessage(
                    chat,
                    {
                        document: pdf,
                        fileName: session.name + '.pdf',
                        mimetype: 'application/pdf',
                        caption:
                            '✅ ' +
                            session.name +
                            '.pdf — ' +
                            session.images.length +
                            ' صورة'
                    },
                    { quoted: msg }
                )

                return
            }

            if (action === 'add') {
                const session = sessions.get(chat)
                const image = quotedImage(msg) || directImage(msg)

                if (!session) {
                    return send(sock, chat, 'مفيش جمع شغال. ابدأ بـ .topdf <اسم الملف>', msg)
                }

                if (!image) {
                    return send(sock, chat, 'اعمل ريبلاي على صورة مع الأمر.', msg)
                }

                const buffer = await downloadImage(sock, msg, image)

                session.images.push(buffer)
                session.bytes += buffer.length

                return send(sock, chat, sessionInfo(session), msg)
            }

            // أي كلمة تانية = بداية جمع جديد باسم الملف
            const name = cleanName(args.join(' '))

            sessions.set(chat, { name, images: [], bytes: 0 })

            const session = sessions.get(chat)

            return send(
                sock,
                chat,
                '📄 جمع الصور شغال على: ' + name + '.pdf\n' +
                    'ابعت الصور واحدة واحدة، ولما تخلص ابعت .topdf done\n' +
                    'أقصى عدد: ' + MAX_IMAGES + ' صورة',
                msg
            )
        } catch (error) {
            console.error('NOX TOPDF ERROR:', error)
            sessions.delete(chat)

            return send(
                sock,
                chat,
                '❌ حصلت مشكلة وأنا بجمع الصور: ' + (error.message || error),
                msg
            )
        }
    }
}
