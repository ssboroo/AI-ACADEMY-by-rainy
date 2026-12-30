import { createHash } from "node:crypto";
function escapeHTML(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
export function welcomeEmail(origin, display) {
  const safeName = display ? " " + escapeHTML(display) : "";
  const action = origin + "/#missions/0-22";
  const subject = "Rainy AI Academy-д тавтай морил!";
  const text =
    "Сайн байна уу" +
    (display ? " " + display : "") +
    "!\n\nБи таны багш Rainy байна. Эхний дадлагаар AI-д файл өгөхдөө ямар мэдээллийг хасахаа суръя.\n\nЭхний төслөө нээх — " +
    action +
    "\nБүх сургалт — " +
    origin +
    "/#courses\n\nТа өөрөө бүртгүүлээгүй бол энэ захидлыг үл тоож болно. Тусламж авах бол business@rainy.studio хаягаар холбогдоорой.";
  const html = `<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${subject}</title></head>
 <body style="margin:0;background:#f2f3f8;color:#1b1a2d;font-family:Arial, sans-serif;">
 <div style="display:none;max-height:0;overflow:hidden">Таны бүртгэл үүслээ. Эхний төслөө Rainy багштай хамт хийцгээе.</div>
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f3f8"><tr><td align="center" style="padding:26px 12px">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;border-radius:24px;background:#fff;overflow:hidden">
 <tr><td style="padding:28px 32px;font-size:21px;font-weight:bold"><img alt="" vertical-align="middle" style="vertical-align:middle;border-radius:9px;margin-right:9px" src="${origin}/icon-small.png" width="32" height="32"> Rainy <span style="letter-spacing:2px;font-size:11px;color:#626377">AI ACADEMY</span></td></tr>
 <tr><td style="padding:30px 32px;background:#fff0df;background-image:linear-gradient(120deg,#ffeedb,#f4edff)">
 <div style="font-size:12px;font-weight:bold;letter-spacing:1.5px;color:#a13d0a">БҮРТГЭЛ АМЖИЛТТАЙ ҮҮСЛЭЭ</div>
 <h1 style="font-size:31px;line-height:1.2;margin:16px 0">Тавтай морил${safeName}!</h1>
 <div style="font-size:16px;line-height:1.6">Би таны багш Rainy байна. Та түвшнээ сонгоод 1,000 хичээлээс өөрт хэрэгтэй сэдвээрээ эхлээрэй.</div></td></tr>
 <tr><td style="padding:30px 32px 8px">
 <div style="font-weight:bold;font-size:12px;letter-spacing:1px;color:#a13d0a">ЭХНИЙ ТӨСӨЛ &nbsp; · &nbsp; 5 ХИЧЭЭЛ &nbsp; · &nbsp; ҮНЭГҮЙ</div>
 <h2 style="font-size:22px;line-height:1.3;margin:12px 0">AI-д ямар файл өгөх вэ?</h2>
 <p style="margin:0 0 24px;line-height:1.65;font-size:16px">Номын жагсаалтын алдааг олуулахад уншигчдын нэр хэрэгтэй юу? Хувийн мэдээллийг хасаад, зөвхөн хэрэгтэй гурван мөрөө сонгон хүсэлтээ бичиж суръя.</p>
 <a href="${action}" style="display:inline-block;background:#bd4307;color:#fff;padding:15px 22px;border-radius:12px;font-size:16px;text-decoration:none;font-weight:bold">Эхний төслөө нээх &nbsp; →</a>
 <p style="margin:21px 0;font-size:14px;line-height:1.6"><a href="${origin}/#courses" style="color:#87350d">Бүх сургалтыг үзэх</a> &nbsp; · &nbsp; <a href="${origin}/#progress" style="color:#87350d">Миний ахиц</a></p></td></tr>
 <tr><td style="border-top:1px solid #eeeef3;padding:22px 32px;font-size:13px;line-height:1.65;color:#636376">Та өөрөө бүртгүүлээгүй бол энэ захидлыг үл тоож болно. Нууц үг, сэргээх кодоо бусдад бүү өгөөрэй.<br>Rainy Studio &nbsp; · &nbsp; <a style="color:#636376" href="mailto:business@rainy.studio">business@rainy.studio</a></td></tr>
 </table></td></tr></table></body></html>`;
  return { subject, text, html };
}
export function welcomeService(db, env, origin) {
  const enabled = !!(env.MAIL_FROM && (env.EMAIL?.send || env.RESEND_API_KEY));
  if (enabled)
    db.exec(
      "CREATE TABLE IF NOT EXISTS welcome_mail (recipient TEXT PRIMARY KEY,uid INTEGER,status TEXT,created INTEGER)",
    );
  const send = async (uid, email, name) => {
    if (!enabled || !email) return;
    try {
      const key = createHash("sha256")
        .update(email.toLowerCase())
        .digest("hex");
      const result = db
        .prepare("INSERT OR IGNORE INTO welcome_mail VALUES(?,?,'pending',?)")
        .run(key, uid, Date.now());
      if (!result.changes) return;
      let status = "check";
      try {
        const msg = {
          from: env.MAIL_FROM,
          to: email,
          ...welcomeEmail(origin, name),
        };
        if (env.EMAIL?.send) {
          await env.EMAIL.send(msg);
          status = "accepted";
        } else {
          const r = await fetch("https://api.resend.com/emails", {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(5000),
            headers: {
              Authorization: "Bearer " + env.RESEND_API_KEY,
              "Content-Type": "application/json",
              "Idempotency-Key": "academy-welcome-" + key,
            },
            body: JSON.stringify(msg),
          });
          if (r.ok && (await r.json()).id) status = "accepted";
        }
      } catch {
        /* Ambiguous delivery. Avoid sending a duplicate. */
      }
      db.prepare("UPDATE welcome_mail SET status=? WHERE recipient=?").run(
        status,
        key,
      );
    } catch {
      console.error("Welcome delivery unavailable");
    }
  };
  send.enabled = enabled;
  return send;
}
