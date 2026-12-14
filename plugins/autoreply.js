'use strict'
/*
▛▀▀〔 💬 autoreply.js〕▀▀▜

 ➤ name : autoreply.js
 ➤ الوظيفه: ردود تلقائية على كلمات وجُمل معروفة
   │ .ردود                      - يعرض كل الردود بأرقامها
   │ .ردود اضف <كلمة | كلمة> # <الرد>  - يضيف رد جديد
   │ .ردود امسح <رقم>           - يشيل رد من القايمة
   │
   │ القايمة كلها في data/autoreplies.json — تقدر تعدّلها من الملف من غير كود.
   │ المطابقة بتتجاهل التشكيل و أ/ا و ى/ي و ة/ه، وبتقبل «ال» أو من غيرها.
   │ الرد بيتبعت كرد على الرسالة نفسها، بحد أدنى ٣٠ ثانية بين كل رد ورد
   │ لنفس الشخص في نفس الشات. البوت مبیردش على رسايله هو.
   │ بيشتغل في الجروبات والشات الفردي.

 👑 by : NØX

 📢 Channel :
 https://whatsapp.com/channel/0029Vb9frB66WaKpWEnUMF2h

 💻 Code :
 https://github.com/ahmedxamk30-cyber/NOX-CODE

▙▄▄〔 ⚡ 〕▄▄▟
*/

const fs = require('fs')
const path = require('path')

const DATA_FILE =
    process.env.NOX_AUTOREPLY_FILE ||
    path.join(__dirname, '..', 'data', 'autoreplies.json')

const STATE_FILE =
    process.env.NOX_AUTOREPLY_STATE ||
    path.join(__dirname, '..', 'data', 'autoreply-state.json')

const DEFAULT_COOLDOWN = 30 * 1000

const DEFAULT_ITEMS = [
    {
        id: 'salawat',
        enabled: true,
        triggers: ['صلي على النبي', 'صلوا على النبي', 'صلو على النبي', 'صلى على النبي', 'صلي علي النبي'],
        reply: 'عليه أفضل الصلاة والسلام'
    },
    {
        id: 'sabah',
        enabled: true,
        triggers: ['صباح الخير', 'صباح الخيرات'],
        reply: 'صباح النور'
    },
    {
        id: 'masa',
        enabled: true,
        triggers: ['مساء الخير', 'مساء الخيرات'],
        reply: 'مساء النور'
    },
    {
        id: 'salam',
        enabled: true,
        triggers: ['السلام عليكم', 'سلام عليكم'],
        reply: 'وعليكم السلام ورحمة الله وبركاته'
    },
    {
        id: 'jomaa',
        enabled: true,
        triggers: ['جمعة مباركة'],
        reply: 'علينا وعليك'
    },
    {
        id: 'kayf',
        enabled: true,
        triggers: ['عامل ايه', 'ازيك', 'اخبارك'],
        reply: 'الحمد لله تمام، وأنت؟'
    },
    {
        id: 'shukr',
        enabled: true,
        triggers: ['شكرا', 'تسلم', 'مشكور'],
        reply: 'العفو'
    },
    {
        id: 'jazak',
        enabled: true,
        triggers: ['جزاك الله خير'],
        reply: 'وإياك'
    },
    {
        id: 'mabrouk',
        enabled: true,
        triggers: ['مبروك'],
        reply: 'الله يبارك فيك'
    },
    {
        id: 'ramadan',
        enabled: true,
        triggers: ['رمضان كريم'],
        reply: 'علينا وعليك'
    },
    {
        id: 'eid',
        enabled: true,
        triggers: ['عيد مبارك', 'كل عام وانتم بخير', 'كل عام وانت بخير'],
        reply: 'كل عام وأنت بخير'
    },
    {
        id: 'tesbah',
        enabled: true,
        triggers: ['تصبح على خير'],
        reply: 'وأنت من أهله'
    },
    {
        id: 'ahlan',
        enabled: true,
        triggers: ['اهلا', 'اهلا وسهلا'],
        reply: 'أهلا بيك'
    },
    {
        id: 'bad-1',
        enabled: true,
        triggers: ['كسم'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-2',
        enabled: true,
        triggers: ['كسمك'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-3',
        enabled: true,
        triggers: ['كس'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-4',
        enabled: true,
        triggers: ['زب'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-5',
        enabled: true,
        triggers: ['زبي'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-6',
        enabled: true,
        triggers: ['نيك'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-7',
        enabled: true,
        triggers: ['النيك'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-8',
        enabled: true,
        triggers: ['ينيك'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-9',
        enabled: true,
        triggers: ['متناك'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-10',
        enabled: true,
        triggers: ['متناكه'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-11',
        enabled: true,
        triggers: ['شرموط'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-12',
        enabled: true,
        triggers: ['شرموطه'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-13',
        enabled: true,
        triggers: ['عرص'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-14',
        enabled: true,
        triggers: ['معرص'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-15',
        enabled: true,
        triggers: ['معرصه'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-16',
        enabled: true,
        triggers: ['قحبه'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-17',
        enabled: true,
        triggers: ['خول'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-18',
        enabled: true,
        triggers: ['طيز'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-19',
        enabled: true,
        triggers: ['زاني'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-20',
        enabled: true,
        triggers: ['احا'],
        reply: 'احتين'
    },
    {
        id: 'bad-21',
        enabled: true,
        triggers: ['خرا'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-22',
        enabled: true,
        triggers: ['مطوه'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-23',
        enabled: true,
        triggers: ['لبوه'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-24',
        enabled: true,
        triggers: ['عاهر'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-25',
        enabled: true,
        triggers: ['منيك'],
        reply: 'الله يسامحك'
    },
    {
        id: 'bad-26',
        enabled: true,
        triggers: ['منيكه'],
        reply: 'الله يسامحك'
    }
]

// ---------- الملفات ----------

function ensureData() {
    try {
        fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true })

        if (!fs.existsSync(DATA_FILE)) {
            fs.writeFileSync(
                DATA_FILE,
                JSON.stringify({ cooldownMs: DEFAULT_COOLDOWN, items: DEFAULT_ITEMS }, null, 2),
                'utf8'
            )
        }
    } catch (error) {
        console.error('NOX AUTOREPLY INIT ERROR:', error)
    }
}

function loadConfig() {
    ensureData()

    try {
        const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))

        if (!parsed || !Array.isArray(parsed.items)) {
            return { cooldownMs: DEFAULT_COOLDOWN, items: DEFAULT_ITEMS }
        }

        return {
            cooldownMs: Number(parsed.cooldownMs) > 0 ? Number(parsed.cooldownMs) : DEFAULT_COOLDOWN,
            items: parsed.items
        }
    } catch (error) {
        console.error('NOX AUTOREPLY READ ERROR:', error)

        return { cooldownMs: DEFAULT_COOLDOWN, items: DEFAULT_ITEMS }
    }
}

function saveConfig(config) {
    try {
        fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true })
        fs.writeFileSync(DATA_FILE, JSON.stringify(config, null, 2), 'utf8')

        return true
    } catch (error) {
        console.error('NOX AUTOREPLY SAVE ERROR:', error)

        return false
    }
}

function loadState() {
    try {
        return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) || {}
    } catch {
        return {}
    }
}

function saveState(state) {
    try {
        fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true })
        fs.writeFileSync(STATE_FILE, JSON.stringify(state), 'utf8')
    } catch (error) {
        console.error('NOX AUTOREPLY STATE ERROR:', error)
    }
}

// ---------- المطابقة ----------

const bodyOf = (msg) =>
    msg?.message?.conversation ||
    msg?.message?.extendedTextMessage?.text ||
    msg?.message?.imageMessage?.caption ||
    msg?.message?.videoMessage?.caption ||
    ''

const senderOf = (msg) =>
    msg?.key?.participant || msg?.participant || msg?.key?.remoteJid || ''

const clean = (text) =>
    String(text || '')
        .toLowerCase()
        .replace(/[\u064B-\u0652\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/[.,!?،؛:"'()\[\]{}<>/\\-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// كلمة واحدة: «ال» اختيارية + المد في آخر حرف (احا / احاا / احااا)
const wordPattern = (part) => {
    const letters = [...part]

    if (!letters.length) return ''

    const head = escapeRegex(letters.slice(0, -1).join(''))
    const tail = escapeRegex(letters[letters.length - 1])

    return '(?:ال)?' + head + tail + '+'
}

// بتقبل «ال» قبل أي كلمة، والمد في آخر الكلمة، وبتحترم حدود الكلمة
function matches(text, trigger) {
    const haystack = clean(text)
    const target = clean(trigger)

    if (!haystack || !target) return false

    const flexible = target
        .split(' ')
        .map((part) => wordPattern(part))
        .join('\\s+')

    const pattern = new RegExp(
        '(^|[\\s])' + flexible + '($|[\\s])',
        'u'
    )

    return pattern.test(haystack)
}

const send = (sock, chat, text, msg) => {
    if (typeof msg?.reply === 'function') return msg.reply(text)

    return sock.sendMessage(chat, { text }, { quoted: msg })
}

// ---------- الأوامر ----------

function isOwner(jid) {
    try {
        const config = require('../config')

        if (typeof config.isOwnerJid === 'function' && config.isOwnerJid(jid)) {
            return true
        }
    } catch {
        // مفيش كونفيج
    }

    return false
}

async function requireAdmin(sock, chat, msg) {
    const sender = senderOf(msg)

    if (isOwner(sender)) return true

    if (!String(chat).endsWith('@g.us')) {
        // في الشات الفردي: لو مفيش كونفيج، بنسمح (بلجن مستقل)
        try {
            require('../config')

            return false
        } catch {
            return true
        }
    }

    try {
        const metadata = await sock.groupMetadata(chat)
        const target = String(sender).split('@')[0].split(':')[0].replace(/\D/g, '')

        const found = (metadata?.participants || []).find((p) => {
            const id = String(p.id || p.jid || p.lid || '').split('@')[0].replace(/\D/g, '')

            return id && id === target
        })

        return !!(found && (found.admin === 'admin' || found.admin === 'superadmin'))
    } catch {
        return false
    }
}

module.exports = {
    command: 'ردود',
    description: 'ردود تلقائية على كلمات معروفة (قايمة قابلة للتعديل)',
    usage: '.ردود | .ردود اضف <كلمة | كلمة> # <الرد> | .ردود امسح <رقم>',
    category: 'tools',

    async before(sock, msg) {
        try {
            if (!msg?.message) return
            if (msg.key?.fromMe) return

            const chat = msg.key?.remoteJid || ''
            const body = bodyOf(msg)

            if (!chat || !body) return

            const config = loadConfig()
            const item = config.items.find(
                (entry) =>
                    entry &&
                    entry.enabled !== false &&
                    entry.reply &&
                    Array.isArray(entry.triggers) &&
                    entry.triggers.some((trigger) => matches(body, trigger))
            )

            if (!item) return

            const sender = senderOf(msg)
            const key = chat + '|' + sender
            const now = Date.now()
            const state = loadState()
            const last = Number(state[key] || 0)

            if (now - last < config.cooldownMs) return

            state[key] = now
            saveState(state)

            await send(sock, chat, item.reply, msg)
        } catch (error) {
            console.error('NOX AUTOREPLY BEFORE ERROR:', error)
        }
    },

    async execute(sock, msg) {
        const chat = msg?.key?.remoteJid || ''
        const body = bodyOf(msg).trim()
        const prefix = (() => {
            try {
                return require('../config').prefix || '.'
            } catch {
                return '.'
            }
        })()

        const args = body.slice(prefix.length).trim().split(/\s+/).slice(1)

        try {
            const config = loadConfig()

            if (!args.length) {
                const lines = config.items.map(
                    (item, index) =>
                        (index + 1) + ') ' + (item.triggers || []).join(' / ') + '\n   ← ' + item.reply
                )

                return send(
                    sock,
                    chat,
                    '💬 الردود التلقائية (' + config.items.length + '):\n\n' +
                        lines.join('\n') +
                        '\n\n➤ .ردود اضف <كلمة | كلمة> # <الرد>\n➤ .ردود امسح <رقم>\n' +
                        '➤ التعديل المباشر: data/autoreplies.json',
                    msg
                )
            }

            if (!(await requireAdmin(sock, chat, msg))) {
                return send(sock, chat, '⛔ تعديل الردود للمشرفين بس.', msg)
            }

            const action = (args[0] || '').toLowerCase()

            if (action === 'اضف' || action === 'أضف') {
                const rest = args.slice(1).join(' ')
                const split = rest.split('#')

                if (split.length < 2) {
                    return send(
                        sock,
                        chat,
                        'الاستخدام: .ردود اضف صباح الخير | صباح الخيرات # صباح النور',
                        msg
                    )
                }

                const triggers = split[0]
                    .split('|')
                    .map((part) => part.trim())
                    .filter(Boolean)

                const reply = split.slice(1).join('#').trim()

                if (!triggers.length || !reply) {
                    return send(sock, chat, 'محتاج كلمة واحدة على الأقل ورد.', msg)
                }

                config.items.push({
                    id: 'custom-' + Date.now(),
                    enabled: true,
                    triggers,
                    reply
                })

                saveConfig(config)

                return send(
                    sock,
                    chat,
                    '✅ اتضاف رد جديد:\n' + triggers.join(' / ') + ' ← ' + reply,
                    msg
                )
            }

            if (action === 'امسح' || action === 'احذف') {
                const index = Number(args[1]) - 1
                const item = config.items[index]

                if (!item) {
                    return send(sock, chat, 'مفيش رد بالرقم ده.', msg)
                }

                config.items.splice(index, 1)
                saveConfig(config)

                return send(
                    sock,
                    chat,
                    '🗑 اتشال: ' + (item.triggers || []).join(' / ') + ' ← ' + item.reply,
                    msg
                )
            }

            return send(
                sock,
                chat,
                'الاستخدام:\n.ردود\n.ردود اضف <كلمة | كلمة> # <الرد>\n.ردود امسح <رقم>',
                msg
            )
        } catch (error) {
            console.error('NOX AUTOREPLY ERROR:', error)

            return send(sock, chat, '❌ حصلت مشكلة: ' + (error.message || error), msg)
        }
    }
}
