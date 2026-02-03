const makeWASocket = require("@whiskeysockets/baileys").default
const { useMultiFileAuthState, fetchLatestBaileysVersion, DisconnectReason } = require("@whiskeysockets/baileys")
const qrcode = require("qrcode-terminal")

// Store users we've already welcomed
const welcomedUsers = new Set()

async function startBot() {
    const { version } = await fetchLatestBaileysVersion()
    const { state, saveCreds } = await useMultiFileAuthState("auth_info")

    const sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: true,
        browser: ["AnimedMerch Bot", "Chrome", "1.0"]
    })

    sock.ev.on("creds.update", saveCreds)

    // CONNECTION
    sock.ev.on("connection.update", (update) => {
        const { connection, lastDisconnect, qr } = update

        if (qr) {
            console.log("📲 Scan this QR with WhatsApp:")
            qrcode.generate(qr, { small: true })
        }

        if (connection === "open") {
            console.log("✅ AnimedMerch Bot Connected!")
        }

        if (connection === "close") {
            const reason = lastDisconnect?.error?.output?.statusCode
            if (reason !== DisconnectReason.loggedOut) {
                console.log("🔄 Reconnecting...")
                startBot()
            } else {
                console.log("❌ Logged out. Delete auth_info and restart.")
            }
        }
    })

    // MESSAGE HANDLER
    sock.ev.on("messages.upsert", async (msg) => {
        const m = msg.messages[0]
        if (!m.message || m.key.fromMe) return

        const from = m.key.remoteJid

        // ❌ Ignore group chats completely
        if (from.endsWith("@g.us")) return

        const text = (
            m.message.conversation ||
            m.message.extendedTextMessage?.text ||
            ""
        ).toLowerCase().trim()

        let reply = ""

        const greetingWords = ["hi", "hello", "hey", "good morning", "good afternoon", "good evening"]

        const isGreeting = greetingWords.includes(text)

        // FIRST MESSAGE / GREETING = SEND MENU + AWAY MESSAGE
        if (!welcomedUsers.has(from) && isGreeting) {
            welcomedUsers.add(from)

            reply =
`Hi! Thanks for contacting Animedmerch.ng 🙌

We are currently away, but we’ll get back to you as soon as possible.

Please choose an option below:

1️⃣ View Products  
2️⃣ Talk to Support  
3️⃣ Business Hours  
4️⃣ Business Address  

Reply with 1, 2, 3 or 4`
        }

        // MENU OPTIONS
        else if (text === "1") {
            reply =
`🛍 Our Products

You can view our full collection here:
https://animedmerch.com

Reply ORDER if you'd like help placing an order.`
        }

        else if (text === "2") {
            reply =
`📞 You're now connected to support.

Please tell us what you need help with and we’ll respond shortly.`
        }

        else if (text === "3") {
            reply =
`🕒 Business Hours

Monday – Saturday  
9:00 AM – 6:00 PM  

You can still leave a message outside these hours and we’ll reply as soon as possible.`
        }

        else if (text === "4") {
            reply =
`📍 Business Address

Promoting Anime Culture T  
Shop 9, Unilag Shopping Complex  
Unilag Junction, Yaba  
Lagos, Nigeria`
        }

        // ORDER SYSTEM
        else if (text === "order") {
            reply =
`📝 Order Request Received!

Please send:
• Product name  
• Quantity  
• Delivery location  

Our team will process your order shortly 🙌`
        }

        // ❌ DO NOT AUTO REPLY TO NORMAL CHAT
        else {
            return
        }

        await sock.sendMessage(from, { text: reply })
        console.log("📩 Replied to", from, "→", text)
    })
}

startBot()
