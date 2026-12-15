// Vercel serverless function — POST /api/contact
// Deux parcours :
//   - type "contact" : formulaire simple de /contact
//   - type "complet" : formulaire interactif de /complet
//
// Variables d'environnement :
//   RESEND_API_KEY     clé sur https://resend.com/api-keys
//   CONTACT_TO_EMAIL   email qui reçoit les demandes
//   CONTACT_FROM       expéditeur (ex. "huitquatre <contact@huitquatre.fr>")
//                      → le domaine doit être vérifié sur resend.com/domains
// En local, le middleware dev d'astro.config.mjs sert /api/* ; en prod, Vercel.
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée." });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body || "{}"); } catch { body = {}; }
  }

  // Honeypot : les bots remplissent le champ invisible → faux succès
  if (body._gotcha) return res.status(200).json({ ok: true });

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    console.error("[contact] config Vercel manquante", {
      RESEND_API_KEY: Boolean(apiKey),
      CONTACT_TO_EMAIL: Boolean(to),
    });
    return res.status(500).json({ error: "Envoi non configuré." });
  }

  const from = process.env.CONTACT_FROM;
  if (!from) {
    console.warn("[contact] CONTACT_FROM absent → repli sur onboarding@resend.dev (domaine non vérifié, envoi limité à la boîte du compte)");
  }

  const type = body.type === "contact" || (body.firstName !== undefined && body.lastName !== undefined)
    ? "contact"
    : "complet";

  let email = "";
  let subject = "";
  let text = "";

  if (type === "contact") {
    const firstName = String(body.firstName || "").trim();
    const lastName = String(body.lastName || "").trim();
    const emailAddr = String(body.email || "").trim();
    const currentSite = String(body.currentSite || "").trim();
    const phone = String(body.phone || "").trim();
    const message = String(body.message || "").trim();
    const rgpd = body.rgpd === true || body.rgpd === "true" || body.rgpd === "on";

    if (!firstName || !lastName || !emailAddr || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddr)) {
      return res.status(400).json({ error: "Prénom, nom, email et message requis." });
    }
    if (!rgpd) {
      return res.status(400).json({ error: "Consentement RGPD requis." });
    }

    email = emailAddr;
    subject = `Nouveau message de contact — ${firstName} ${lastName}`;
    text = [
      `Nom : ${lastName}`,
      `Prénom : ${firstName}`,
      `Email : ${emailAddr}`,
      `Site actuel : ${currentSite || "—"}`,
      `Téléphone : ${phone || "—"}`,
      "RGPD : accepté",
      "",
      "Message :",
      message,
    ].join("\n");
  } else {
    const name = String(body.name || "").trim();
    const emailAddr = String(body.email || "").trim();
    const project = String(body.project || "—").trim();
    const site = String(body.site || "—").trim();
    const needs = String(body.needs || body.options || "—").trim();
    const message = String(body.message || "").trim();

    if (!name || !emailAddr || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddr)) {
      return res.status(400).json({ error: "Nom et email valide requis." });
    }

    email = emailAddr;
    subject = `Nouveau projet Le Complet — ${project} (${name})`;
    text = [
      "Offre : Le Complet — 1 990 € une fois (ou 4 × 497,50 € sans frais)",
      `Projet : ${project}`,
      `Site actuel : ${site}`,
      `Priorités : ${needs}`,
      `Contact : ${name} — ${emailAddr}`,
      "",
      "Message :",
      message || "—",
    ].join("\n");
  }

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: from || "huitquatre <onboarding@resend.dev>",
      to: [to],
      reply_to: email,
      subject,
      text,
    }),
  });

  if (!r.ok) {
    const detail = await r.text().catch(() => "");
    console.error("[contact] Resend a refusé l'envoi", r.status, detail);
    return res.status(502).json({ error: "Échec de l'envoi, réessayez." });
  }

  console.log("[contact] demande envoyée", { type, to });
  return res.status(200).json({ ok: true });
}
