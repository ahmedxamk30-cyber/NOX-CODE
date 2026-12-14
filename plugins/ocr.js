'use strict'
/*
▛▀▀〔 🔍 ocr.js〕▀▀▜

 ➤ name : ocr.js
 ➤ الوظيفه: قراءة النص اللي جوه الصور (عربي/إنجليزي/الاتنين مع بعض)
   │ .ocr               - ريبلاي على صورة: يقرا عربي وإنجليزي مع بعض
   │ .ocr ara           - عربي بس
   │ .ocr eng           - إنجليزي بس
   │ .ocr <كود لغة>     - أي لغة tesseract بيدعمها (fra, deu, spa, ita, rus, tur ...)
   │
   │ بيشتغل من غير أي مفتاح: tesseract.js (JavaScript + WASM، مش محتاج build native
   │ فبيشتغل على Termux). ملفات اللغة بتتنزّل أول مرة وتتخزن في كاش محلي.
   │ اختياري: لو حطيت OCR_SPACE_KEY في .env، بيستخدمه كخطة بديلة لو tesseract مطلعش نص.
   │
   │ محتاج: npm install tesseract.js

 👑 by : NØX

 📢 Channel :
 https://whatsapp.com/channel/0029Vb9frB66WaKpWEnUMF2h

 💻 Code :
 https://github.com/ahmedxamk30-cyber/NOX-CODE

▙▄▄〔 ⚡ 〕▄▄▟
*/

const path = require('path')

const CACHE_DIR = process.env.NOX_OCR_CACHE || path.join(process.cwd(), '.nox-ocr-cache')
const DEFAULT_LANGS = 'ara+eng'
const SPACE_URL = 'https://api.ocr.space/parse/image'

const ALIASES = { ar: 'ara', en: 'eng', arz: 'ara' }

let workerPromise = null
let workerLangs = ''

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

// ووركر واحد متخزن، بيتعاد بس لو اللغة اتغيرت
async function getWorker(langs) {
    const { createWorker } = require('tesseract.js')

    if (!workerPromise || workerLangs !== langs) {
        if (workerPromise) {
            try {
                const old = await workerPromise
                await old.terminate()
            } catch {
                // مفيش حاجة نعملها لو القديم مات
            }
        }

        workerLangs = langs

        workerPromise = createWorker(langs.split('+'), 1, {
            cachePath: CACHE_DIR,
            logger: () => {}
        })
    }

    return workerPromise
}

// المسار الأساسي: tesseract.js — من غير مفتاح ولا حساب
async function tesseractRead(buffer, langs) {
    const worker = await getWorker(langs)
    const { data } = await worker.recognize(buffer)

    return {
        text: String(data.text || '').replace(/[ \t]+\n/g, '\n').trim(),
        confidence: Math.round(data.confidence || 0),
        engine: 'tesseract'
    }
}

// مسار اختياري: OCR.space لو فيه مفتاح في .env
async function spaceRead(buffer, lang) {
    const key = process.env.OCR_SPACE_KEY

    if (!key) return null

    const form = new FormData()
    form.append('apikey', key)
    form.append('language', lang)
    form.append('isOverlayRequired', 'false')
    form.append('OCREngine', '1')
    form.append('scale', 'true')
    form.append('file', new Blob([buffer], { type: 'image/jpeg' }), 'image.jpg')

    const res = await fetch(SPACE_URL, { method: 'POST', body: form })

    if (!res.ok) return null

    const data = await res.json()

    if (data.IsErroredOnProcessing) return null

    const text = (data.ParsedResults || [])
        .map((item) => item.ParsedText || '')
        .join('\n')
        .trim()

    return text ? { text, confidence: null, engine: 'ocr.space' } : null
}

module.exports = {
    command: 'ocr',
    description: 'قراءة النص من الصور (OCR) من غير أي مفتاح',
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
            const langs = wanted ? (ALIASES[wanted] || wanted) : DEFAULT_LANGS

            const buffer = await downloadImage(sock, msg, image)

            if (!buffer || !buffer.length) {
                return send(sock, chat, 'مقدرتش أنزّل الصورة، جرّب تبعتها تاني.', msg)
            }

            let result = null
            let problem = ''

            try {
                result = await tesseractRead(buffer, langs)
            } catch (error) {
                problem = error.message || String(error)
                console.error('NOX OCR TESSERACT ERROR:', error)
            }

            // لو tesseract مطلعش نص وفيه مفتاح OCR.space، بنجرب الخطة البديلة
            if ((!result || !result.text) && process.env.OCR_SPACE_KEY) {
                try {
                    result = await spaceRead(buffer, langs.split('+')[0])
                } catch (error) {
                    console.error('NOX OCR SPACE ERROR:', error)
                }
            }

            if (!result || !result.text) {
                return send(
                    sock,
                    chat,
                    'مفيش نص واضح في الصورة.' +
                        (problem ? '\n(الخطأ: ' + problem + ')' : '') +
                        '\nجرّب صورة أوضح أو حدد اللغة: .ocr eng',
                    msg
                )
            }

            let text = result.text

            if (text.length > 3500) {
                text = text.slice(0, 3500) + '\n... (النص طويل واتقص)'
            }

            const meta =
                result.engine === 'tesseract' && result.confidence
                    ? ' (دقة ' + result.confidence + '%)'
                    : ''

            const warning =
                result.engine === 'tesseract' && result.confidence && result.confidence < 40
                    ? '\n\n⚠ الدقة ضعيفة، غالبًا اللغة غلط أو الصورة مش واضحة. جرّب .ocr ara أو .ocr eng'
                    : ''

            return send(
                sock,
                chat,
                '📄 النص اللي في الصورة' + meta + ':\n\n' + text + warning,
                msg
            )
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
