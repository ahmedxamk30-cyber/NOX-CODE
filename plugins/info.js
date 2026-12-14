'use strict'
/*
▛▀▀〔 🔎 info.js〕▀▀▜

 ➤ name : info.js
 ➤ الوظيفه: معلومات حساب أو قناة من ٨ مواقع، + تحليل شخصية اختياري بالـAI
   │ .info <لينك>              - يقرأ المنصة من اللينك
   │ .info <منصة> <يوزر>       - مثال: .info instagram nox
   │ المنصات: youtube, tiktok, instagram, facebook, x, telegram, snapchat, github
   │
   │ تحليل الشخصية بيشتغل بس لو فيه مفتاح AI في .env:
   │ NOX_AI_KEY (أو AI_API_KEY) واختياري AI_BASE_URL و AI_MODEL
   │ لو المفتاح مش موجود، البلجن بيرجع بيانات الحساب بس ومبيقفلش.

 👑 by : NØX

 📢 Channel :
 https://whatsapp.com/channel/0029Vb9frB66WaKpWEnUMF2h

 💻 Code :
 https://github.com/ahmedxamk30-cyber/NOX-CODE

▙▄▄〔 ⚡ 〕▄▄▟
*/

const UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/124.0 Safari/537.36'

const PLATFORMS = {
    youtube: 'youtube.com',
    tiktok: 'tiktok.com',
    instagram: 'instagram.com',
    facebook: 'facebook.com',
    x: 'x.com',
    twitter: 'x.com',
    telegram: 't.me',
    snapchat: 'snapchat.com',
    github: 'github.com'
}

const bodyOf = (msg) =>
    msg?.message?.conversation ||
    msg?.message?.extendedTextMessage?.text ||
    msg?.message?.imageMessage?.caption ||
    ''

const argsOf = (msg) => bodyOf(msg).trim().split(/\s+/).slice(1)

const send = (sock, chat, text, msg) =>
    sock.sendMessage(chat, { text }, { quoted: msg })

const decode = (text) =>
    String(text || '')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim()

async function getHtml(url) {
    const res = await fetch(url, {
        headers: { 'user-agent': UA, 'accept-language': 'ar,en;q=0.8' },
        redirect: 'follow'
    })

    return { status: res.status, html: await res.text() }
}

function meta(html, property) {
    const patterns = [
        new RegExp('<meta[^>]+property=["\']' + property + '["\'][^>]+content=["\']([^"\']*)', 'i'),
        new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]+property=["\']' + property + '["\']', 'i'),
        new RegExp('<meta[^>]+name=["\']' + property + '["\'][^>]+content=["\']([^"\']*)', 'i')
    ]

    for (const pattern of patterns) {
        const match = html.match(pattern)

        if (match) return decode(match[1])
    }

    return ''
}

// كل منصة ليها طريقة قراءة تناسبها
const readers = {
    async github(user) {
        const res = await fetch('https://api.github.com/users/' + user, {
            headers: { 'user-agent': 'NOX-CODE', accept: 'application/vnd.github+json' }
        })

        if (!res.ok) return null

        const data = await res.json()

        return {
            name: data.name || data.login,
            username: data.login,
            bio: data.bio || '',
            followers: data.followers,
            following: data.following,
            extra: data.public_repos + ' ريبو عام',
            avatar: data.avatar_url,
            link: data.html_url
        }
    },

    async youtube(user) {
        const handle = user.startsWith('@') ? user : '@' + user
        const url = 'https://www.youtube.com/oembed?url=' +
            encodeURIComponent('https://www.youtube.com/' + handle) + '&format=json'
        const res = await fetch(url, { headers: { 'user-agent': UA } })

        if (!res.ok) return null

        const data = await res.json()

        return {
            name: data.author_name || '',
            username: handle,
            bio: '',
            extra: 'قناة يوتيوب',
            avatar: data.thumbnail_url || '',
            link: data.author_url || 'https://www.youtube.com/' + handle
        }
    },

    async tiktok(user) {
        const handle = user.startsWith('@') ? user : '@' + user
        const url = 'https://www.tiktok.com/oembed?url=' +
            encodeURIComponent('https://www.tiktok.com/' + handle)
        const res = await fetch(url, { headers: { 'user-agent': UA } })

        if (!res.ok) return null

        const data = await res.json()

        return {
            name: data.author_name || '',
            username: handle,
            bio: data.title || '',
            extra: 'حساب تيك توك',
            avatar: data.thumbnail_url || '',
            link: 'https://www.tiktok.com/' + handle
        }
    },

    async telegram(user) {
        const { html } = await getHtml('https://t.me/' + user)
        const title = meta(html, 'og:title') || meta(html, 'twitter:title')
        const description = meta(html, 'og:description') || meta(html, 'twitter:description')
        const avatar = meta(html, 'og:image')

        if (!title && !description) return null

        const members = html.match(/tgme_page_extra">([^<]+)</i)

        return {
            name: title.replace(/^Telegram:\s*/i, ''),
            username: '@' + user,
            bio: description,
            extra: members ? decode(members[1]) : 'قناة/حساب تيليجرام',
            avatar,
            link: 'https://t.me/' + user
        }
    },

    async snapchat(user) {
        const { html } = await getHtml('https://www.snapchat.com/add/' + user)

        return pageCard(html, '@' + user, 'https://www.snapchat.com/add/' + user)
    },

    async instagram(user) {
        const { html } = await getHtml('https://www.instagram.com/' + user + '/')

        return pageCard(html, '@' + user, 'https://www.instagram.com/' + user + '/')
    },

    async facebook(user) {
        const { html } = await getHtml('https://www.facebook.com/' + user)

        return pageCard(html, user, 'https://www.facebook.com/' + user)
    },

    async x(user) {
        const handle = user.replace(/^@/, '')
        const { html } = await getHtml('https://x.com/' + handle)

        return pageCard(html, '@' + handle, 'https://x.com/' + handle)
    }
}

// قراءة عامة من وسوم og لأي صفحة
function pageCard(html, username, link) {
    const title = meta(html, 'og:title') || meta(html, 'twitter:title')
    const description = meta(html, 'og:description') || meta(html, 'description')
    const avatar = meta(html, 'og:image')

    if (!title && !description) return null

    return {
        name: title,
        username,
        bio: description,
        extra: '',
        avatar,
        link
    }
}

function detect(link) {
    let host = ''

    try {
        host = new URL(link).hostname.replace(/^www\./, '')
    } catch {
        return null
    }

    for (const [name, domain] of Object.entries(PLATFORMS)) {
        if (host === domain || host.endsWith('.' + domain) || host === 'youtu.be') {
            return { platform: name === 'twitter' ? 'x' : name, user: userFromLink(name, link) }
        }
    }

    return null
}

function userFromLink(platform, link) {
    const clean = link.split('?')[0].replace(/\/+$/, '')
    const parts = clean.split('/')
    const last = parts[parts.length - 1] || ''
    const beforeLast = parts[parts.length - 2] || ''

    if (platform === 'telegram') return last.replace(/^s\//, '')
    if (platform === 'youtube') return last.startsWith('@') ? last : beforeLast || last
    if (platform === 'facebook') return last
    if (platform === 'x' || platform === 'twitter') return last

    return last.replace(/^@/, '')
}

// تحليل اختياري بالـAI — بيشتغل بس لو فيه مفتاح
async function analyze(profile) {
    const key = process.env.NOX_AI_KEY || process.env.AI_API_KEY

    if (!key) return null

    const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '')
    const model = process.env.AI_MODEL || 'gpt-4o-mini'

    const prompt =
        'حلل شخصية صاحب الحساب ده من البيانات المتاحة، في ٤ سطور بالعربي المصري، ' +
        'من غير تخمين زيادة عن اللازم. لو البيانات قليلة قول كده.\n\n' +
        'المنصة: ' + profile.platform + '\n' +
        'الاسم: ' + (profile.name || '-') + '\n' +
        'اليوزر: ' + (profile.username || '-') + '\n' +
        'الوصف: ' + (profile.bio || '-') + '\n' +
        'أرقام: ' + (profile.extra || '-')

    const res = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            authorization: 'Bearer ' + key
        },
        body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 400
        })
    })

    if (!res.ok) return null

    const data = await res.json()

    return data?.choices?.[0]?.message?.content?.trim() || null
}

module.exports = {
    command: 'info',
    description: 'معلومات حساب من مواقع التواصل + تحليل شخصية اختياري',
    usage: '.info <لينك> | .info <منصة> <يوزر>',
    category: 'tools',

    async execute(sock, msg) {
        const chat = msg.key.remoteJid
        const args = argsOf(msg)

        try {
            if (!args.length) {
                return send(
                    sock,
                    chat,
                    'الاستخدام:\n' +
                        '.info <لينك الحساب>\n' +
                        '.info <منصة> <اليوزر>\n\n' +
                        'المنصات: ' + Object.keys(PLATFORMS).join(', '),
                    msg
                )
            }

            let platform = ''
            let user = ''

            const first = args[0].toLowerCase()

            if (PLATFORMS[first]) {
                platform = first === 'twitter' ? 'x' : first
                user = args[1] || ''
            } else if (args[0].includes('http') || args[0].includes('.')) {
                const found = detect(args[0])

                if (!found) {
                    return send(
                        sock,
                        chat,
                        'مش عارف اللينك ده. ابعت اللينك كامل أو حدد المنصة: ' +
                            Object.keys(PLATFORMS).join(', '),
                        msg
                    )
                }

                platform = found.platform
                user = found.user
            } else {
                return send(
                    sock,
                    chat,
                    'حدد المنصة الأول: ' + Object.keys(PLATFORMS).join(', ') +
                        '\nمثال: .info instagram ' + args[0],
                    msg
                )
            }

            if (!user) {
                return send(sock, chat, 'محتاج اسم الحساب أو اللينك.', msg)
            }

            await send(sock, chat, '🔎 بدور على الحساب...', msg)

            const reader = readers[platform]

            if (!reader) {
                return send(sock, chat, 'المنصة دي مش مدعومة لسه.', msg)
            }

            let card = null

            try {
                card = await reader(user.replace(/^@/, ''))
            } catch (error) {
                console.error('NOX INFO READ ERROR:', error)
            }

            if (!card) {
                return send(
                    sock,
                    chat,
                    'مقدرتش أجيب بيانات الحساب من ' + platform + '.\n' +
                        'غالبًا الموقع بيقفل بياناته على الزوار، أو الحساب مش موجود/مقفول.',
                    msg
                )
            }

            const profile = { platform, ...card }
            const analysis = await analyze(profile).catch(() => null)

            const lines = [
                '▛▀▀〔 🔎 NØX INFO 〕▀▀▜',
                '',
                ' ➤ المنصة: ' + platform,
                ' ➤ الاسم: ' + (card.name || '-'),
                ' ➤ اليوزر: ' + (card.username || '-')
            ]

            if (card.bio) lines.push(' ➤ الوصف: ' + card.bio)
            if (card.extra) lines.push(' ➤ أرقام: ' + card.extra)

            lines.push(' ➤ اللينك: ' + (card.link || '-'))

            if (analysis) {
                lines.push('', ' 🧠 تحليل الشخصية:', analysis)
            } else {
                lines.push(
                    '',
                    ' 🧠 تحليل الشخصية: محتاج مفتاح AI في الإعدادات (اختياري) — البيانات فوق شغالة من غيره.'
                )
            }

            lines.push('', '▙▄▄〔 ⚡ NØX 〕▄▄▟')

            return send(sock, chat, lines.join('\n'), msg)
        } catch (error) {
            console.error('NOX INFO ERROR:', error)

            return send(
                sock,
                chat,
                '❌ حصلت مشكلة وأنا بجيب المعلومات: ' + (error.message || error),
                msg
            )
        }
    }
}
