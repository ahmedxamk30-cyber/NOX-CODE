'use strict'
/*
▛▀▀〔 🗜️ compress.js〕▀▀▜

 ➤ name : compress.js
 ➤ الوظيفه: تقليل حجم الصور وتحويل التنسيق
   │ .compress                 - ريبلاي على صورة: يضغطها بجودة ٦٠ وأقصى عرض ١٢٨٠
   │ .compress <جودة>          - جودة من ١ لـ١٠٠ (مثال: .compress 45)
   │ .compress <جودة> <مقاس>  - وأقصى بُعد بالمقاس اللي تحدده (مثال: .compress 45 800)
   │ .compress jpg|png         - تحويل التنسيق (يقبل الاتنين مع بعض: .compress 60 1000 png)
   │
   │ محتاج: npm install jimp
   │ بيشتغل مع jpg / png / bmp / tiff. مش بيلمس الفيديو.

 👑 by : NØX

 📢 Channel :
 https://whatsapp.com/channel/0029Vb9frB66WaKpWEnUMF2h

 💻 Code :
 https://github.com/ahmedxamk30-cyber/NOX-CODE

▙▄▄〔 ⚡ 〕▄▄▟
*/

const Jimp = require('jimp')

const DEFAULTS = { quality: 60, maxSize: 1280, format: 'jpg' }
const MAX_INPUT_BYTES = 20 * 1024 * 1024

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

const human = (bytes) => {
    if (bytes < 1024) return bytes + ' بايت'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' كيلو'
    return (bytes / (1024 * 1024)).toFixed(2) + ' ميجا'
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

function parseArgs(args) {
    const options = { ...DEFAULTS }

    for (const arg of args) {
        const value = arg.toLowerCase()

        if (value === 'jpg' || value === 'jpeg') {
            options.format = 'jpg'
        } else if (value === 'png') {
            options.format = 'png'
        } else if (/^\d+$/.test(value)) {
            const number = Number(value)

            if (number >= 1 && number <= 100) {
                options.quality = number
            } else if (number >= 100) {
                options.maxSize = Math.min(number, 4096)
            }
        }
    }

    return options
}

module.exports = {
    command: 'compress',
    description: 'تقليل حجم الصور وتحويل التنسيق',
    usage: '.compress [جودة] [أقصى مقاس] [jpg|png]',
    category: 'tools',

    async execute(sock, msg) {
        const chat = msg.key.remoteJid

        try {
            const image = quotedImage(msg) || directImage(msg)

            if (!image) {
                return send(
                    sock,
                    chat,
                    'اعمل ريبلاي على صورة، أو ابعت الصورة ومعاها الأمر.\n' +
                        'مثال: .compress 45 800',
                    msg
                )
            }

            const options = parseArgs(argsOf(msg))
            const buffer = await downloadImage(sock, msg, image)

            if (!buffer || !buffer.length) {
                return send(sock, chat, 'مقدرتش أنزّل الصورة، جرّب تبعتها تاني.', msg)
            }

            if (buffer.length > MAX_INPUT_BYTES) {
                return send(
                    sock,
                    chat,
                    'الصورة كبيرة أوي (' + human(buffer.length) + '). الحد الأقصى ٢٠ ميجا.',
                    msg
                )
            }

            const picture = await Jimp.read(buffer)

            if (picture.bitmap.width > options.maxSize ||
                picture.bitmap.height > options.maxSize) {
                picture.resize(options.maxSize, Jimp.AUTO)
            }

            if (options.format === 'png') {
                picture.deflateLevel(9)
            } else {
                picture.quality(options.quality)
            }

            const mime = options.format === 'png' ? Jimp.MIME_PNG : Jimp.MIME_JPEG
            const output = await picture.getBufferAsync(mime)
            const ratio = Math.round((1 - output.length / buffer.length) * 100)

            await sock.sendMessage(
                chat,
                {
                    document: output,
                    fileName: 'nox-compressed.' + options.format,
                    mimetype: mime,
                    caption:
                        '✅ تم الضغط\n' +
                        'قبل: ' + human(buffer.length) + '\n' +
                        'بعد: ' + human(output.length) +
                        (ratio > 0 ? ' (وفّرت ' + ratio + '%)' : '') + '\n' +
                        'المقاس: ' + picture.bitmap.width + '×' + picture.bitmap.height
                },
                { quoted: msg }
            )
        } catch (error) {
            console.error('NOX COMPRESS ERROR:', error)

            return send(
                sock,
                chat,
                '❌ مقدرتش أضغط الصورة: ' + (error.message || error) +
                    '\n(لو التنسيق مش مدعوم جرّب تحوّله الأول: .compress png)',
                msg
            )
        }
    }
}
