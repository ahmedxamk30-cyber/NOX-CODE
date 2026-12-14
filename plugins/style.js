'use strict'
/*
▛▀▀〔 🎨 style.js〕▀▀▜

 ➤ name : style.js
 ➤ الوظيفه: تزويق النص بأشكال يونيكود جاهزة
   │ .style <النص>        - يعرض كل الأشكال المتاحة، وكل شكل جنبه رقمه
   │ .style <رقم> <النص>  - يعرض شكل واحد بس بالرقم
   │
   │ ملاحظة مهمة:
   │ الأشكال اللي بتعتمد على رموز يونيكود خاصة (bold / italic / script / fraktur ...)
   │ شغالة مع الحروف الإنجليزية والأرقام فقط. النص العربي بيفضل زي ما هو.
   │ الأشكال اللي بتأطّر النص أو بتحط خط فوقه/تحته شغالة مع أي لغة (عربي/إنجليزي).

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

// تحويل بالاعتماد على بداية البلوك (البلوكات المتصلة زي bold / sans / mono)
function byBase(text, upper, lower, digit) {
    let out = ''

    for (const char of text) {
        const code = char.codePointAt(0)

        if (code >= 65 && code <= 90) {
            out += String.fromCodePoint(upper + code - 65)
        } else if (code >= 97 && code <= 122) {
            out += String.fromCodePoint(lower + code - 97)
        } else if (digit && code >= 48 && code <= 57) {
            out += String.fromCodePoint(digit + code - 48)
        } else {
            out += char
        }
    }

    return out
}

// تحويل بجدول صريح (للبلوكات اللي فيها فراغات زي script / fraktur / double-struck)
function byTable(text, upper, lower, digits) {
    let out = ''

    for (const char of text) {
        const code = char.codePointAt(0)

        if (code >= 65 && code <= 90) {
            out += upper[code - 65]
        } else if (code >= 97 && code <= 122) {
            out += lower[code - 97]
        } else if (digits && code >= 48 && code <= 57) {
            out += digits[code - 48]
        } else {
            out += char
        }
    }

    return out
}

const SCRIPT_UPPER = [...'𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵']
const SCRIPT_LOWER = [...'𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏']
const FRAKTUR_UPPER = [...'𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ']
const FRAKTUR_LOWER = [...'𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷']
const DOUBLE_UPPER = [...'𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ']
const DOUBLE_LOWER = [...'𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫']
const ITALIC_LOWER = [...'𝑎𝑏𝑐𝑑𝑒𝑓𝑔ℎ𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧']
const SMALL_CAPS = [...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ']
const DOUBLE_DIGITS = [...'𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡']

// أشكال بتحط علامة بعد كل حرف (شغالة مع أي لغة)
function combine(text, mark) {
    let out = ''

    for (const char of text) {
        out += char === ' ' ? char : char + mark
    }

    return out
}

// إطار بسيط حوالين النص (شغال مع أي لغة)
function frame(text, corner) {
    const lines = text.split('\n')
    const width = Math.max(...lines.map((line) => [...line].length), 1) + 2
    const [top, side, bottom] = corner

    const body = lines
        .map((line) => side + ' ' + line + ' '.repeat(width - [...line].length - 1) + side)
        .join('\n')

    return top.repeat(width + 2) + '\n' + body + '\n' + bottom.repeat(width + 2)
}

// خط فاصل فوق النص وتحته
function ruled(text, line) {
    const width = Math.max(...text.split('\n').map((row) => [...row].length), 3)

    return line.repeat(width) + '\n' + text + '\n' + line.repeat(width)
}

const STYLES = [
    {
        name: 'عريض',
        ascii: true,
        run: (text) => byBase(text, 0x1d400, 0x1d41a, 0x1d7ce)
    },
    {
        name: 'مائل',
        ascii: true,
        run: (text) => byTable(text, [...'𝑨𝑩𝑪𝑫𝑬𝑭𝑮𝑯𝑰𝑱𝑲𝑳𝑴𝑵𝑶𝑷𝑸𝑹𝑺𝑻𝑼𝑽𝑾𝑿𝒀𝒁'], ITALIC_LOWER)
    },
    {
        name: 'عريض مائل',
        ascii: true,
        run: (text) => byBase(text, 0x1d468, 0x1d482)
    },
    {
        name: 'Sans عريض',
        ascii: true,
        run: (text) => byBase(text, 0x1d5d4, 0x1d5ee, 0x1d7ec)
    },
    {
        name: 'Sans عادي',
        ascii: true,
        run: (text) => byBase(text, 0x1d5a0, 0x1d5ba, 0x1d7e2)
    },
    {
        name: 'Sans عريض مائل',
        ascii: true,
        run: (text) => byBase(text, 0x1d63c, 0x1d656)
    },
    {
        name: 'خط اليد (Script)',
        ascii: true,
        run: (text) => byTable(text, SCRIPT_UPPER, SCRIPT_LOWER)
    },
    {
        name: 'قوطي (Fraktur)',
        ascii: true,
        run: (text) => byTable(text, FRAKTUR_UPPER, FRAKTUR_LOWER)
    },
    {
        name: 'مفرّغ (Double-struck)',
        ascii: true,
        run: (text) => byTable(text, DOUBLE_UPPER, DOUBLE_LOWER, DOUBLE_DIGITS)
    },
    {
        name: 'ماكينة كاتبة (Monospace)',
        ascii: true,
        run: (text) => byBase(text, 0x1d670, 0x1d68a, 0x1d7f6)
    },
    {
        name: 'دواير (Circled)',
        ascii: true,
        run: (text) => byBase(text, 0x24b6, 0x24d0, 0x2460)
    },
    {
        name: 'مربعات (Squared)',
        ascii: true,
        run: (text) => byBase(text, 0x1f130, 0x1f130)
    },
    {
        name: 'حروف صغيرة (Small caps)',
        ascii: true,
        run: (text) => byTable(text, SMALL_CAPS, SMALL_CAPS)
    },
    {
        name: 'عريض عريض (Fullwidth)',
        ascii: true,
        run: (text) => byBase(text, 0xff21, 0xff41, 0xff10)
    },
    {
        name: 'خط فوق النص',
        ascii: false,
        run: (text) => combine(text, '\u0305')
    },
    {
        name: 'خط تحت النص',
        ascii: false,
        run: (text) => combine(text, '\u0332')
    },
    {
        name: 'مشطوب',
        ascii: false,
        run: (text) => combine(text, '\u0336')
    },
    {
        name: 'إطار',
        ascii: false,
        run: (text) => frame(text, ['─', '│', '─'])
    },
    {
        name: 'إطار مزدوج',
        ascii: false,
        run: (text) => frame(text, ['═', '║', '═'])
    },
    {
        name: 'خط فاصل',
        ascii: false,
        run: (text) => ruled(text, '─')
    },
    {
        name: 'زخرفة',
        ascii: false,
        run: (text) => '꧁ ' + text + ' ꧂'
    }
]

const NOTE =
    'ملاحظة: الأشكال اللي فوق الأرقام ١-١٤ بتشتغل مع الحروف الإنجليزية والأرقام بس، ' +
    'والنص العربي بيفضل زي ما هو. من ١٥ لـ' + STYLES.length + ' شغالة مع أي لغة.'

module.exports = {
    command: 'style',
    description: 'تزويق النص بأشكال يونيكود',
    usage: '.style <النص> | .style <رقم> <النص>',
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
                        '.style <النص>        ← كل الأشكال مع أرقامها\n' +
                        '.style <رقم> <النص>  ← شكل واحد\n\n' +
                        'مثال: .style 1 NOX STORE',
                    msg
                )
            }

            // .style <رقم> <النص>
            if (/^\d+$/.test(args[0]) && args.length > 1) {
                const index = Number(args[0]) - 1
                const text = args.slice(1).join(' ')
                const style = STYLES[index]

                if (!style) {
                    return send(
                        sock,
                        chat,
                        'مفيش شكل بالرقم ده. الأرقام من ١ لـ' + STYLES.length + '.',
                        msg
                    )
                }

                return send(sock, chat, style.run(text), msg)
            }

            const text = args.join(' ')

            if (text.length > 200) {
                return send(
                    sock,
                    chat,
                    'النص طويل أوي. خليه أقل من ٢٠٠ حرف.',
                    msg
                )
            }

            const lines = STYLES.map(
                (style, index) => (index + 1) + ') ' + style.name + ': ' + style.run(text)
            )

            return send(sock, chat, lines.join('\n\n') + '\n\n' + NOTE, msg)
        } catch (error) {
            console.error('NOX STYLE ERROR:', error)

            return send(
                sock,
                chat,
                '❌ حصلت مشكلة وأنا بزوّق النص: ' + (error.message || error),
                msg
            )
        }
    }
}
