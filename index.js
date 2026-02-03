const makeWASocket = require("@whiskeysockets/baileys").default
const { 
    useMultiFileAuthState, 
    fetchLatestBaileysVersion, 
    DisconnectReason 
} = require("@whiskeysockets/baileys")

const qrcode = require("qrcode")

async function startBot() {
    try {
        const { version } = await fetchLatestBaileysVersion()
        const { state, saveCreds } = await useMultiFileAuthState("auth_info")

        const sock = makeWASocket({
            version,
            auth: state,
            connectTimeoutMs: 60_000,
            keepAliveIntervalMs: 30_000,
            printQRInTerminal: false,
            browser: ["AnimedMerch Bot", "Chrome", "1.0"]
        })

        // CONNECTION STATUS
        sock.ev.on("connection.update", async (update) => {
            const { connection, lastDisconnect, qr } = update

            if (qr) {
                const qrImg = await qrcode.toString(qr, { type: "terminal" })
                console.log("\n📲 SCAN THIS QR WITH WHATSAPP:\n")
                console.log(qrImg)
            }

            if (connection === "open") {
                console.log("✅ WhatsApp Connected Successfully!")
            }

            if (connection === "close") {
                const shouldReconnect =
                    lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut

                console.log("❌ Connection closed.")

                if (shouldReconnect) {
                    console.log("🔄 Reconnecting in 5 seconds...")
                    setTimeout(startBot, 5000)
                } else {
                    console.log("🚪 Logged out. Delete auth_info and scan QR again.")
                }
            }
        })

        // SAVE SESSION
        sock.ev.on("creds.update", saveCreds)

        // MESSAGE HANDLER
        sock.ev.on("messages.upsert", async ({ messages }) => {
            const msg = messages[0]
            if (!msg.message || msg.key.fromMe) return

            const from = msg.key.remoteJid
            const text =
                msg.message.conversation ||
                msg.message.extendedTextMessage?.text

            if (!text) return

            let reply = ""

            switch (text.trim()) {
                case "1":
                    reply = "🛍 Products: https://animedmerch.ng"
                    break
                case "2":
                    reply = "📞 Support: +234901234567"
                    break
                case "3":
                    reply = "🕒 Business Hours: Mon-Sat 9AM - 6PM"
                    break
                case "4":
                    reply = "💳 Payments: https://animedmerch.ng/pay"
                    break
                default:
                    reply = "👋 Welcome to AnimedMerch!\n\nSend:\n1️⃣ Products\n2️⃣ Support\n3️⃣ Hours\n4️⃣ Payments"
            }

            await sock.sendMessage(from, { text: reply })
            console.log("📩 Replied to:", from, "->", text)
        })

    } catch (err) {
        console.log("⚠️ Bot crashed, restarting in 5 seconds...")
        console.log(err)
        setTimeout(startBot, 5000)
    }
}

startBot()
