'use strict'
/*
▛▀▀〔 🔍 ocr.js〕▀▀▜

 ➤ name : ocr.js
 ➤ الوظيفه: قراءة النص اللي جوه الصور (عربي/إنجليزي/أي لغة) عن طريق OCR.space
   │ .ocr               - ريبلاي على صورة: بيجرّب عربي الأول، ولو مفيش نص يجرب إنجليزي
   │ .ocr ara           - عربي بس
   │ .ocr eng           - إنجليزي بس
   │ .ocr <كود لغة>     - أي لغة OCR.space بيدعمها (fre, ger, spa, ita, por, rus, tur ...)
   │
   │ محتاج: مفتاح مجاني من https://ocr.space/ocrapi يتحط في .env باسم OCR_SPACE_KEY
   │ محتاج: Node 18 أو أحدث (fetch / FormData / Blob جوه Node نفسه)

 👑 by : NØX

 📢 Channel :
 https://whatsapp.com/channel/0029Vb9frB66WaKpWEnUMF2h

 💻 Code :
 https://github.com/ahmedxamk30-cyber/NOX-CODE

▙▄▄〔 ⚡ 〕▄▄▟
*/

const API_URL = 'https://api.ocr.space/parse/image'
const TRY_ORDER = ['ara', 'eng']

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

// تنزيل الصورة (سواء كانت هي الرسالة نفسها أو صورة مردود عليها)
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

// استدعاء OCR.space وإرجاع النص
async function readImage(buffer, lang) {
    const key = process.env.OCR_SPACE_KEY

    if (!key) {
        throw new Error('مفيش مفتاح OCR_SPACE_KEY في .env')
    }

    const form = new FormData()
    form.append('apikey', key)
    form.append('language', lang)
    form.append('isOverlayRequired', 'false')
    form.append('OCREngine', '1')
    form.append('scale', 'true')
    form.append('file', new Blob([buffer], { type: 'image/jpeg' }), 'image.jpg')

    const res = await fetch(API_URL, { method: 'POST', body: form })

    if (!res.ok) {
        throw new Error('OCR.space رد بـ HTTP ' + res.status)
    }

    const data = await res.json()

    if (data.IsErroredOnProcessing) {
        const reason = Array.isArray(data.ErrorMessage)
            ? data.ErrorMessage.join(' | ')
            : data.ErrorMessage

        throw new Error(reason || 'الخدمة رفضت الصورة')
    }

    return (data.ParsedResults || [])
        .map((item) => item.ParsedText || '')
        .join('\n')
        .trim()
}

module.exports = {
    command: 'ocr',
    description: 'قراءة النص من الصور (OCR)',
    usage: '.ocr [ara|eng|كود لغة]',
    category: 'tools',

    async execute(sock, msg) {
        const chat = msg.key.remoteJid

        try {
            const image = quotedImage(msg) || directImage(msg)

            if (!image) {
                return send(
                    sock,
                    chat,
                    'اعمل ريبلاي على صورة، أو ابعت الصورة ومعاها الأمر.',
                    msg
                )
            }

            const wanted = (argsOf(msg)[0] || '').toLowerCase()
            const langs = wanted
                ? [wanted === 'ar' ? 'ara' : wanted === 'en' ? 'eng' : wanted]
                : TRY_ORDER

            const buffer = await downloadImage(sock, msg, image)

            if (!buffer || !buffer.length) {
                return send(sock, chat, 'مقدرتش أنزّل الصورة، جرّب تبعتها تاني.', msg)
            }

            let text = ''

            for (const lang of langs) {
                text = await readImage(buffer, lang)

                if (text) break
            }

            if (!text) {
                return send(
                    sock,
                    chat,
                    'مفيش نص واضح في الصورة. جرّب صورة أوضح أو حدد اللغة: .ocr eng',
                    msg
                )
            }

            if (text.length > 3500) {
                text = text.slice(0, 3500) + '\n... (النص طويل واتقص)'
            }

            return send(sock, chat, '📄 النص اللي في الصورة:\n\n' + text, msg)
        } catch (error) {
            console.error('NOX OCR ERROR:', error)

            return send(
                sock,
                chat,
                '❌ مقدرتش أقرا الصورة: ' + (error.message || error),
                msg
            )
        }
    }
}
