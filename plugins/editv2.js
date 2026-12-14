'use strict'
/*
▛▀▀〔 🎬 editv2.js〕▀▀▜

 ➤ name : editv2.js
 ➤ الوظيفه: بحث عن إيديتات تيك توك بكلمة
   │ .edit <كلمة البحث>   - بيرجّع نتايج من تيك توك
   │
   │ لو فيه API متظبط في .env بيرجّع نتايج حقيقية (اسم الفيديو، صاحبه، المشاهدات، اللينك):
   │   NOX_TIKTOK_API   = لينك البحث اللي بيرجّع JSON
   │   NOX_TIKTOK_KEY   = مفتاح الـAPI (بيتبعت في الهيدر x-rapidapi-key)
   │ لو مفيش، بيرجّع لينكات بحث جاهزة على تيك توك بدل ما يقف.

 👑 by : NØX

 📢 Channel :
 https://whatsapp.com/channel/0029Vb9frB66WaKpWEnUMF2h

 💻 Code :
 https://github.com/ahmedxamk30-cyber/NOX-CODE

▙▄▄〔 ⚡ 〕▄▄▟
*/

const MAX_RESULTS = 6

const bodyOf = (msg) =>
    msg?.message?.conversation ||
    msg?.message?.extendedTextMessage?.text ||
    msg?.message?.imageMessage?.caption ||
    ''

const argsOf = (msg) => bodyOf(msg).trim().split(/\s+/).slice(1)

const send = (sock, chat, text, msg) =>
    sock.sendMessage(chat, { text }, { quoted: msg })

const number = (value) => {
    if (typeof value !== 'number') return '-'

    if (value >= 1000000) return (value / 1000000).toFixed(1) + 'M'
    if (value >= 1000) return (value / 1000).toFixed(1) + 'K'

    return String(value)
}

// بيرجّع لينكات بحث جاهزة (بتشتغل من غير أي مفتاح)
const searchLinks = (query) => {
    const encoded = encodeURIComponent(query)

    return [
        '🔗 لينكات بحث جاهزة:',
        '• فيديوهات: https://www.tiktok.com/search/video?q=' + encoded,
        '• هاشتاج: https://www.tiktok.com/tag/' + encoded.replace(/%20/g, ''),
        '• بحث عام: https://www.tiktok.com/search?q=' + encoded
    ].join('\n')
}

async function fromApi(query) {
    const endpoint = process.env.NOX_TIKTOK_API
    const key = process.env.NOX_TIKTOK_KEY

    if (!endpoint) return null

    const url = endpoint.includes('%s')
        ? endpoint.replace('%s', encodeURIComponent(query))
        : endpoint + (endpoint.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(query)

    const headers = { 'user-agent': 'NOX-CODE', accept: 'application/json' }

    if (key) {
        headers['x-rapidapi-key'] = key
        headers['x-rapidapi-host'] = new URL(endpoint).hostname
    }

    const res = await fetch(url, { headers })

    if (!res.ok) return null

    const data = await res.json()

    // بندور على أي مصفوفة نتايج في الرد بأي شكل
    const list =
        data?.data?.videos ||
        data?.videos ||
        data?.item_list ||
        data?.data ||
        data?.items ||
        (Array.isArray(data) ? data : null)

    if (!Array.isArray(list)) return null

    return list.slice(0, MAX_RESULTS).map((item) => {
        const stats = item.stats || item.statistics || {}
        const author = item.author || item.authorMeta || {}

        return {
            title: (item.title || item.desc || item.description || 'بدون عنوان').slice(0, 80),
            author: author.uniqueId || author.nickname || author.name || '-',
            plays: number(stats.playCount || stats.play_count || item.playCount),
            link:
                item.url ||
                item.share_url ||
                (item.id ? 'https://www.tiktok.com/@' + (author.uniqueId || '') + '/video/' + item.id : '')
        }
    })
}

module.exports = {
    command: 'edit',
    description: 'بحث إيديتات تيك توك بكلمة',
    usage: '.edit <كلمة البحث>',
    category: 'tools',

    async execute(sock, msg) {
        const chat = msg.key.remoteJid
        const query = argsOf(msg).join(' ').trim()

        try {
            if (!query) {
                return send(
                    sock,
                    chat,
                    'الاستخدام: .edit <كلمة البحث>\nمثال: .edit stickman edit',
                    msg
                )
            }

            let results = null

            try {
                results = await fromApi(query)
            } catch (error) {
                console.error('NOX EDIT API ERROR:', error)
            }

            if (!results || !results.length) {
                return send(
                    sock,
                    chat,
                    '🎬 نتايج "' + query + '"\n\n' +
                        'مفيش API متظبط للبحث، فدي لينكات جاهزة تفتحها بنفسك:\n\n' +
                        searchLinks(query),
                    msg
                )
            }

            const lines = results.map(
                (item, index) =>
                    (index + 1) + ') ' + item.title + '\n' +
                    '   👤 ' + item.author + ' · 👁 ' + item.plays +
                    (item.link ? '\n   🔗 ' + item.link : '')
            )

            return send(
                sock,
                chat,
                '🎬 نتايج "' + query + '"\n\n' + lines.join('\n\n'),
                msg
            )
        } catch (error) {
            console.error('NOX EDIT ERROR:', error)

            return send(
                sock,
                chat,
                '❌ حصلت مشكلة في البحث: ' + (error.message || error),
                msg
            )
        }
    }
}
