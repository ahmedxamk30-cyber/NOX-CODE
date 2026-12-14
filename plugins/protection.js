'use strict'
/*
▛▀▀〔 🛡️ protection.js〕▀▀▜

 ➤ name : protection.js
 ➤ الوظيفه: بانل حماية كامل للمجموعة — ٧ عناصر كل واحد يتفتح ويتقفل لوحده
   │ .حماية              - يعرض بانل إعدادات الحماية
   │ .حماية <رقم>        - يفتح/يقفل عنصر (١ لـ٧)
   │ .حماية كلمات        - يعرض الكلمات الممنوعة
   │ .حماية اضف <كلمة>   - يضيف كلمة للقايمة (ويشغّل عنصر الكلمات)
   │ .حماية امسح <كلمة>  - يشيل كلمة من القايمة
   │
   │ .منع روابط          - فتح/قفل عنصر الروابط بسرعة
   │ .منع روابط الحالة   - يقول الروابط مقفولة ولا مفتوحة
   │
   │ العناصر: ١ المجموعة (مشرفين بس) · ٢ الميديا · ٣ الروابط · ٤ التوجيه
   │          ٥ المعرفات (المنشن الجماعي) · ٦ المرفقات · ٧ كلمات ممنوعة
   │
   │ القواعد: جروبات بس، المشرفين والمالك مستثنيين، والبوت لازم يكون مشرف
   │ عشان يمسح ويطرد. الحالة بتتحفظ في data/protection.json لكل جروب.
   │ أي مخالفة = مسح الرسالة + تحذير، وبعد ٣ تحذيرات طرد من الجروب.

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
    process.env.NOX_PROTECTION_FILE ||
    path.join(__dirname, '..', 'data', 'protection.json')

const MAX_WARNINGS = 5
const WARN_WINDOW = 48 * 60 * 60 * 1000 // العدّاد بيتصفّر بعد ٤٨ ساعة من أول تحذير
const META_TTL = Number(process.env.NOX_PROTECTION_META_TTL || 60 * 1000)
const PANEL_TTL = 5 * 60 * 1000
const NOT_ADMIN_TTL = 10 * 60 * 1000

const RULES = [
    { key: 'group', label: 'المجموعة' },
    { key: 'media', label: 'الميديا' },
    { key: 'links', label: 'الروابط' },
    { key: 'forward', label: 'التوجيه' },
    { key: 'mentions', label: 'المعرفات' },
    { key: 'attachments', label: 'المرفقات' },
    { key: 'words', label: 'كلمات ممنوعة' }
]

// http/https, wa.me, chat.whatsapp.com, t.me, وأي دومين معروف
const LINK_PATTERN =
    /(https?:\/\/|www\.|wa\.me\/|chat\.whatsapp\.com|t\.me\/|telegram\.me\/|discord\.gg\/|bit\.ly\/|tinyurl\.com\/|\b[a-z0-9-]+\.(com|net|org|io|me|ly|gg|info|xyz|shop|store|site|online|app|dev|link|tv|co)\b)/i

const MENTION_PATTERN = /(@everyone|@all|@الكل|الكل\s*فوق)/i

const prefix = () => {
    try {
        return require('../config').prefix || '.'
    } catch {
        return '.'
    }
}

const isOwner = (jid) => {
    try {
        const config = require('../config')

        if (typeof config.isOwnerJid === 'function' && config.isOwnerJid(jid)) {
            return true
        }
    } catch {
        // مفيش كونفيج — بنكمل بالطريقة العادية
    }

    return false
}

const isEliteNumber = (number) => {
    try {
        return require('../haykala/elite.js').isElite(number) === true
    } catch {
        return false
    }
}

const number = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')

const sameJid = (a, b) => {
    const first = number(a)
    const second = number(b)

    return !!first && first === second
}

const DEFAULT_WORDS = [
    'كسم',
    'كسمك',
    'كس',
    'زب',
    'زبي',
    'نيك',
    'النيك',
    'ينيك',
    'متناك',
    'متناكه',
    'شرموط',
    'شرموطه',
    'عرص',
    'معرص',
    'معرصه',
    'قحبه',
    'خول',
    'طيز',
    'زاني',
    'خرا',
    'مطوه',
    'لبوه',
    'عاهر',
    'منيك',
    'منيكه'
]

// ---------- الحالة على القرص ----------

const emptyGroup = () => ({
    rules: RULES.reduce((all, rule) => ({ ...all, [rule.key]: false }), {}),
    words: [...DEFAULT_WORDS],
    seeded: true,
    warnings: {},
    panelAt: 0,
    meta: null,
    notAdminAt: 0
})

function loadState() {
    try {
        const raw = fs.readFileSync(DATA_FILE, 'utf8')

        const parsed = JSON.parse(raw)

        return parsed && typeof parsed === 'object' ? parsed : { groups: {} }
    } catch {
        return { groups: {} }
    }
}

function saveState(state) {
    try {
        fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true })
        fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf8')

        return true
    } catch (error) {
        console.error('NOX PROTECTION SAVE ERROR:', error)

        return false
    }
}

function groupState(state, chat) {
    if (!state.groups) state.groups = {}
    if (!state.groups[chat]) state.groups[chat] = emptyGroup()

    const group = state.groups[chat]

    if (!group.rules) group.rules = emptyGroup().rules
    if (!Array.isArray(group.words)) group.words = []
    if (!group.warnings) group.warnings = {}

    if (group.seeded !== true) {
        for (const word of DEFAULT_WORDS) {
            if (!group.words.some((item) => cleanWord(item) === cleanWord(word))) {
                group.words.push(word)
            }
        }

        group.seeded = true
    }

    return group
}

// ---------- قراءة الرسالة ----------

const bodyOf = (msg) =>
    msg?.message?.conversation ||
    msg?.message?.extendedTextMessage?.text ||
    msg?.message?.imageMessage?.caption ||
    msg?.message?.videoMessage?.caption ||
    msg?.message?.documentMessage?.caption ||
    msg?.message?.documentWithCaptionMessage?.message?.documentMessage?.caption ||
    ''

const contextOf = (msg) =>
    msg?.message?.extendedTextMessage?.contextInfo ||
    msg?.message?.imageMessage?.contextInfo ||
    msg?.message?.videoMessage?.contextInfo ||
    msg?.message?.audioMessage?.contextInfo ||
    msg?.message?.documentMessage?.contextInfo ||
    msg?.message?.documentWithCaptionMessage?.message?.documentMessage?.contextInfo ||
    msg?.message?.stickerMessage?.contextInfo ||
    null

const senderOf = (msg) =>
    msg?.key?.participant || msg?.participant || msg?.key?.remoteJid || ''

const isMedia = (msg) =>
    !!(msg?.message?.imageMessage ||
        msg?.message?.videoMessage ||
        msg?.message?.audioMessage ||
        msg?.message?.pttMessage)

const isAttachment = (msg) =>
    !!(msg?.message?.documentMessage ||
        msg?.message?.documentWithCaptionMessage)

const isForwarded = (msg) => {
    const info = contextOf(msg)

    return !!(info && (info.isForwarded || (info.forwardingScore || 0) > 0))
}

const mentionsMany = (msg) => {
    const info = contextOf(msg)
    const mentioned = info?.mentionedJid || []

    return mentioned.length >= 3 || MENTION_PATTERN.test(bodyOf(msg))
}

const cleanWord = (text) =>
    String(text || '')
        .toLowerCase()
        .replace(/[\u064B-\u0652\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ')
        .trim()

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// بتقبل "ال" قبل أي كلمة في العبارة، وبتحترم حدود الكلمة
const hasBannedWord = (body, words) => {
    const text = cleanWord(body)

    if (!text || !words.length) return ''

    for (const word of words) {
        const target = cleanWord(word)

        if (!target) continue

        const flexible = target
            .split(' ')
            .map((part) => '(?:ال)?' + escapeRegex(part))
            .join('\\s+')

        const pattern = new RegExp(
            '(^|[\\s.,!?،؛:()\\[\\]{}<>/\\-])' + flexible + '($|[\\s.,!?،؛:()\\[\\]{}<>/\\-])',
            'u'
        )

        if (pattern.test(text)) return word
    }

    return ''
}

// ---------- معلومات المجموعة ----------

async function groupMeta(sock, chat, group, state) {
    const now = Date.now()

    if (group.meta && now - group.meta.at < META_TTL) return group.meta

    try {
        const metadata = await sock.groupMetadata(chat)
        const participants = metadata?.participants || []
        const botJid = sock.user?.id || sock.user?.jid || sock.user?.lid || ''

        const admins = []

        for (const participant of participants) {
            if (participant.admin !== 'admin' && participant.admin !== 'superadmin') continue

            for (const field of [participant.id, participant.jid, participant.lid, participant.phoneNumber]) {
                const value = number(field)

                if (value && !admins.includes(value)) admins.push(value)
            }
        }

        const bot = participants.find(
            (p) => sameJid(p.id, botJid) || sameJid(p.jid, botJid) || sameJid(p.lid, botJid)
        )

        const meta = {
            at: now,
            admins,
            botAdmin: !!(bot && (bot.admin === 'admin' || bot.admin === 'superadmin'))
        }

        group.meta = meta
        saveState(state)

        return meta
    } catch (error) {
        console.error('NOX PROTECTION META ERROR:', error)

        return group.meta || { at: now, admins: [], botAdmin: false }
    }
}

// بيقبل رقم واحد أو أكتر (عشان LID والرقم العادي مع بعض)
const isAdmin = (meta, value) => {
    const list = Array.isArray(value) ? value : [number(value)]
    const admins = meta.admins || []

    return list.some((item) => !!item && admins.includes(item))
}

// ---------- الرسايل ----------

const reply = async (sock, chat, text, msg, mentions) => {
    const payload = { text }

    if (mentions && mentions.length) payload.mentions = mentions

    if (typeof msg?.reply === 'function') return msg.reply(text, mentions ? { mentions } : {})

    return sock.sendMessage(chat, payload, { quoted: msg })
}

const panelText = (group) => {
    const line = (rule, index) => {
        const enabled = !!group.rules[rule.key]
        const icon = enabled ? '🔒' : '🔓'
        const status = enabled ? 'مقفول' : 'مفتوح'

        const extra =
            rule.key === 'words'
                ? ' (' + group.words.length + ' كلمة)'
                : ''

        return ' ' + index + '️⃣ ' + rule.label + '  ' + icon + ' ' + status + extra
    }

    return [
        '▛▀▀〔 🛡️ إعدادات الحماية 〕▀▀▜',
        '',
        ...RULES.map((rule, index) => line(rule, index + 1)),
        '',
        ' ➤ .حماية <رقم>  لفتح/قفل العنصر',
        ' ➤ .حماية كلمات  لعرض الكلمات الممنوعة',
        ' ➤ .حماية اضف <كلمة> / .حماية امسح <كلمة>',
        '',
        '▙▄▄〔 ⚡ NØX 〕▄▄▟'
    ].join('\n')
}

// ---------- تنفيذ القواعد ----------

const remainingTime = (ms) => {
    const hours = Math.floor(ms / (60 * 60 * 1000))
    const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000))

    if (hours >= 1) return hours + ' ساعة' + (minutes ? ' و' + minutes + ' دقيقة' : '')

    return Math.max(minutes, 1) + ' دقيقة'
}

const resetLabel = (resetAt) => {
    const when = new Date(resetAt).toLocaleString('ar-EG', {
        timeZone: process.env.NOX_TZ || 'Africa/Cairo',
        dateStyle: 'short',
        timeStyle: 'short'
    })

    return 'بعد ' + remainingTime(resetAt - Date.now()) + ' (' + when + ')'
}

async function punish(sock, chat, msg, sender, group, state, reason) {
    const senderKey = sender
    const now = Date.now()

    let entry = group.warnings[senderKey]

    // توافق مع الشكل القديم (كان رقم لوحده)
    if (typeof entry === 'number') {
        entry = { count: entry, firstAt: now, lastAt: now }
    }

    if (!entry || typeof entry !== 'object') {
        entry = { count: 0, firstAt: now, lastAt: now }
    }

    if (!entry.firstAt) entry.firstAt = now

    // نافذة ثابتة: العدّاد بيتصفّر بعد ٤٨ ساعة من أول تحذير
    if (now - entry.firstAt >= WARN_WINDOW) {
        entry = { count: 0, firstAt: now, lastAt: now }
    }

    entry.count += 1
    entry.lastAt = now

    group.warnings[senderKey] = entry

    const count = entry.count
    const resetAt = entry.firstAt + WARN_WINDOW

    saveState(state)

    try {
        await sock.sendMessage(chat, { delete: msg.key })
    } catch (error) {
        console.error('NOX PROTECTION DELETE ERROR:', error)
    }

    if (count >= MAX_WARNINGS) {
        try {
            await sock.groupParticipantsUpdate(chat, [sender], 'remove')

            delete group.warnings[senderKey]
            saveState(state)

            return sock.sendMessage(chat, {
                text:
                    '🚷 تم إخراج @' + number(sender) + ' من المجموعة.\n' +
                    '📌 السبب: ' + reason + ' (' + MAX_WARNINGS + ' تحذيرات).',
                mentions: [sender]
            })
        } catch (error) {
            console.error('NOX PROTECTION KICK ERROR:', error)

            return reply(
                sock,
                chat,
                '⚠ تحذير ' + count + '/' + MAX_WARNINGS + ' لـ @' + number(sender) +
                    '\n📌 السبب: ' + reason +
                    '\n(مقدرتش أخرجه — اتأكد إن البوت مشرف)',
                msg,
                [sender]
            )
        }
    }

    return reply(
        sock,
        chat,
        '⚠ تحذير لـ @' + number(sender) + '\n' +
            '📌 السبب: ' + reason + '\n' +
            '📊 التحذير: ' + count + '/' + MAX_WARNINGS + '\n' +
            '⏳ هيتصفّر العدّاد: ' + resetLabel(resetAt) + '\n' +
            '👢 التحذير الخامس = طرد من المجموعة.',
        msg,
        [sender]
    )
}

async function check(sock, msg) {
    const chat = msg?.key?.remoteJid || ''

    if (!chat.endsWith('@g.us')) return false
    if (msg.key?.fromMe) return false
    if (!msg.message) return false

    const state = loadState()
    const group = state.groups?.[chat]

    if (!group || !group.rules) return false

    const enabled = RULES.filter((rule) => group.rules[rule.key]).map((rule) => rule.key)

    if (!enabled.length) return false

    const body = bodyOf(msg)
    const currentPrefix = prefix()

    // أوامر البوت نفسها مش بتتحسب مخالفة
    if (body && body.toLowerCase().startsWith(currentPrefix.toLowerCase())) return false

    const sender = senderOf(msg)

    if (!sender) return false
    if (isOwner(sender)) return false

    const meta = await groupMeta(sock, chat, group, state)

    const senderNumbers = msg.senderNumbers?.length
        ? msg.senderNumbers
        : [number(sender)]

    if (isAdmin(meta, senderNumbers)) return false

    if (!meta.botAdmin) {
        const now = Date.now()

        if (now - (group.notAdminAt || 0) > NOT_ADMIN_TTL) {
            group.notAdminAt = now
            saveState(state)

            await reply(
                sock,
                chat,
                '🛡 الحماية مش شغالة: البوت مش مشرف في المجموعة.\n' +
                    'ارفع البوت مشرف عشان يقدر يمسح الرسايل ويطرد.',
                msg
            )
        }

        return false
    }

    let reason = ''

    if (group.rules.group) {
        reason = 'المجموعة مقفولة — المشرفين بس اللي يبعتوا'
    } else if (group.rules.media && isMedia(msg)) {
        reason = 'ممنوع إرسال صور أو فيديوهات أو صوتيات'
    } else if (group.rules.links && LINK_PATTERN.test(body)) {
        reason = 'ممنوع إرسال الروابط'
    } else if (group.rules.forward && isForwarded(msg)) {
        reason = 'ممنوع إعادة توجيه الرسايل'
    } else if (group.rules.mentions && mentionsMany(msg)) {
        reason = 'ممنوع المنشن الجماعي'
    } else if (group.rules.attachments && isAttachment(msg)) {
        reason = 'ممنوع إرسال ملفات أو مستندات'
    } else if (group.rules.words) {
        const word = hasBannedWord(body, group.words)

        if (word) reason = 'كلمة ممنوعة: ' + word
    }

    if (!reason) return false

    await punish(sock, chat, msg, sender, group, state, reason)

    return true
}

// ---------- الأوامر ----------

async function toggle(sock, chat, group, state, index, msg) {
    const rule = RULES[index]

    if (!rule) {
        return reply(sock, chat, 'مفيش عنصر بالرقم ده. الأرقام من ١ لـ' + RULES.length, msg)
    }

    group.rules[rule.key] = !group.rules[rule.key]
    group.panelAt = Date.now()
    saveState(state)

    return reply(
        sock,
        chat,
        (group.rules[rule.key] ? '🔒 اتقفل: ' : '🔓 اتفتح: ') + rule.label + '\n\n' + panelText(group),
        msg
    )
}

async function wordsCommand(sock, chat, group, state, args, msg) {
    const action = (args[1] || '').toLowerCase()
    const value = args.slice(2).join(' ').trim()

    if (!action) {
        const list = group.words.length
            ? group.words.map((word, index) => (index + 1) + ') ' + word).join('\n')
            : 'القايمة فاضية.'

        return reply(
            sock,
            chat,
            '🚫 الكلمات الممنوعة (' + group.words.length + '):\n' + list +
                '\n\n➤ .حماية اضف <كلمة>\n➤ .حماية امسح <كلمة>',
            msg
        )
    }

    if (action === 'اضف' || action === 'أضف' || action === 'add') {
        if (!value) return reply(sock, chat, 'اكتب الكلمة بعد الأمر: .حماية اضف <كلمة>', msg)

        if (group.words.some((word) => cleanWord(word) === cleanWord(value))) {
            return reply(sock, chat, 'الكلمة دي موجودة في القايمة أصلاً.', msg)
        }

        group.words.push(value)
        group.rules.words = true
        saveState(state)

        return reply(
            sock,
            chat,
            '✅ اتضافت: ' + value + '\n🚫 عدد الكلمات: ' + group.words.length +
                '\n(عنصر الكلمات بقى مقفول)',
            msg
        )
    }

    if (action === 'امسح' || action === 'احذف' || action === 'remove') {
        if (!value) return reply(sock, chat, 'اكتب الكلمة بعد الأمر: .حماية امسح <كلمة>', msg)

        const before = group.words.length

        group.words = group.words.filter((word) => cleanWord(word) !== cleanWord(value))
        saveState(state)

        if (group.words.length === before) {
            return reply(sock, chat, 'الكلمة دي مش موجودة في القايمة.', msg)
        }

        return reply(
            sock,
            chat,
            '🗑 اتشالت: ' + value + '\n🚫 عدد الكلمات: ' + group.words.length,
            msg
        )
    }

    return reply(
        sock,
        chat,
        'الاستخدام:\n.حماية كلمات\n.حماية اضف <كلمة>\n.حماية امسح <كلمة>',
        msg
    )
}

async function requireAdmin(sock, chat, msg, group, state) {
    const meta = await groupMeta(sock, chat, group, state)
    const sender = senderOf(msg)

    const senderNumbers = msg.senderNumbers?.length
        ? msg.senderNumbers
        : [number(sender)]

    const isOwnerNumber = senderNumbers.some((value) => isOwner(value + '@s.whatsapp.net'))

    if (isOwnerNumber || isAdmin(meta, senderNumbers) || senderNumbers.some((value) => isEliteNumber(value))) {
        return true
    }

    await reply(sock, chat, '⛔ الأمر ده للمشرفين بس.', msg)

    return false
}

module.exports = {
    command: ['حماية', 'منع'],
    description: 'بانل حماية المجموعة — ٧ عناصر',
    usage: '.حماية | .حماية <رقم> | .حماية كلمات | .حماية اضف <كلمة> | .حماية امسح <كلمة>',
    category: 'group',
    group: true,

    // بتتنادى لكل رسالة — دي اللي بتطبّق القواعد
    async before(sock, msg) {
        try {
            // البلجن متسجل بأمرين، فالدالة بتتنادى مرتين على نفس الرسالة
            if (msg && msg.__noxProtectionSeen) return

            if (msg) msg.__noxProtectionSeen = true

            const chat = msg?.key?.remoteJid || ''

            if (!chat.endsWith('@g.us')) return

            const state = loadState()
            const group = state.groups?.[chat]

            if (!group) return

            const body = bodyOf(msg).trim()

            // رقم لوحده بعد البانل = فتح/قفل العنصر
            if (/^[1-7]$/.test(body) && Date.now() - (group.panelAt || 0) < PANEL_TTL) {
                if (!(await requireAdmin(sock, chat, msg, group, state))) return

                group.panelAt = Date.now()

                await toggle(sock, chat, group, state, Number(body) - 1, msg)

                return
            }

            await check(sock, msg)
        } catch (error) {
            console.error('NOX PROTECTION BEFORE ERROR:', error)
        }
    },

    async execute(sock, msg) {
        const chat = msg?.key?.remoteJid || ''

        if (!chat.endsWith('@g.us')) {
            return reply(sock, chat, '🛡 أوامر الحماية للمجموعات بس.', msg)
        }

        const state = loadState()
        const group = groupState(state, chat)

        if (!(await requireAdmin(sock, chat, msg, group, state))) return

        const body = bodyOf(msg).trim()
        const currentPrefix = prefix()
        const parts = body.slice(currentPrefix.length).trim().split(/\s+/)
        const command = (parts[0] || '').toLowerCase()
        const args = parts.slice(1)

        try {
            if (command === 'منع') {
                const what = (args[0] || '').toLowerCase()

                if (what === 'روابط' && args[1] && /الحاله|الحالة/.test(args[1])) {
                    const enabled = !!group.rules.links

                    return reply(
                        sock,
                        chat,
                        '🔗 الروابط: ' + (enabled ? '🔒 مقفول' : '🔓 مفتوح'),
                        msg
                    )
                }

                if (what === 'روابط' || !what) {
                    return toggle(sock, chat, group, state, 2, msg)
                }

                return reply(sock, chat, 'الاستخدام: .منع روابط  |  .منع روابط الحالة', msg)
            }

            if (!args.length) {
                group.panelAt = Date.now()
                saveState(state)

                return reply(sock, chat, panelText(group), msg)
            }

            const first = args[0].toLowerCase()

            if (/^[1-7]$/.test(first)) {
                return toggle(sock, chat, group, state, Number(first) - 1, msg)
            }

            if (first === 'كلمات' || first === 'الكلمات') {
                return wordsCommand(sock, chat, group, state, args, msg)
            }

            if (first === 'اضف' || first === 'أضف') {
                return wordsCommand(sock, chat, group, state, ['كلمات', 'اضف', ...args.slice(1)], msg)
            }

            if (first === 'امسح' || first === 'احذف') {
                return wordsCommand(sock, chat, group, state, ['كلمات', 'امسح', ...args.slice(1)], msg)
            }

            return reply(
                sock,
                chat,
                'الاستخدام:\n.حماية\n.حماية <رقم ١-٧>\n.حماية كلمات\n.حماية اضف <كلمة>\n.حماية امسح <كلمة>',
                msg
            )
        } catch (error) {
            console.error('NOX PROTECTION ERROR:', error)

            return reply(sock, chat, '❌ حصلت مشكلة: ' + (error.message || error), msg)
        }
    }
}
