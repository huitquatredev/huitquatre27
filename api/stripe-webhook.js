import Stripe from "stripe";
import {
  createEvent,
  deleteEvent,
  formatDateFr,
  getEvent,
  meetLinkFromEvent,
  patchEvent,
} from "./_google.js";

// Stripe signe le corps brut : on désactive le body parser de Vercel.
export const config = { api: { bodyParser: false } };

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function sendConfirmation({ to, name, date, meetLink }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[stripe-webhook] RESEND_API_KEY manquant, email non envoyé");
    return false;
  }
  const from = process.env.CONTACT_FROM || "huitquatre <onboarding@resend.dev>";
  const replyTo = process.env.CONTACT_TO_EMAIL;
  const dateLabel = formatDateFr(date);
  const meet = meetLink || process.env.MEET_LINK || "";

  const text = [
    `Bonjour ${name},`,
    "",
    `Votre Jour J est confirmé pour le ${dateLabel}.`,
    "",
    "Démarrage : 9 h (ou l'heure convenue).",
    meet
      ? `Visio Google Meet : ${meet}`
      : "Le lien visio vous sera envoyé séparément.",
    "",
    "À apporter le jour J :",
    "- votre logo, vos couleurs et vos typographies ;",
    "- vos textes, photos et la structure des pages ;",
    "- les accès à l'ancien site si vous migrez.",
    "",
    "Si des textes manquent, on part de faux texte (lorem ipsum) que vous modifierez ensuite dans le CMS.",
    "",
    "À bientôt,",
    "Julien — huitquatre",
  ].join("\n");

  const payload = {
    from,
    to: [to],
    subject: `Votre Jour J est réservé — ${dateLabel}`,
    text,
  };
  if (replyTo) payload.reply_to = replyTo;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend ${res.status}: ${detail}`);
  }
  return true;
}

export async function sendAdminNotification({
  firstName,
  lastName,
  email,
  phone,
  dateLabel,
  company,
  project,
  sessionId,
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY manquant");
  const from = process.env.CONTACT_FROM || "huitquatre <onboarding@resend.dev>";
  const to = process.env.BOOKING_NOTIFY_EMAIL || "huitquatre.dev@gmail.com";
  const fullName = [firstName, lastName].filter(Boolean).join(" ");

  const text = [
    "Nouveau Jour J réservé.",
    "",
    `Prénom : ${firstName || "—"}`,
    `Nom : ${lastName || "—"}`,
    `Email : ${email || "—"}`,
    `Téléphone : ${phone || "—"}`,
    `Date réservée : ${dateLabel}`,
    `Entreprise : ${company || "—"}`,
    `Projet : ${project || "—"}`,
    "",
    `Paiement : 690 € (Stripe ${sessionId})`,
  ].join("\n");

  const payload = {
    from,
    to: [to],
    subject: `Nouveau Jour J réservé — ${dateLabel} — ${fullName || "Client"}`,
    text,
  };
  if (email) payload.reply_to = email;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend ${res.status}: ${detail}`);
  }
}

async function confirmSession(session) {
  const meta = session.metadata || {};
  const date = meta.date;
  if (!date) throw new Error("metadata.date manquant");

  const email = session.customer_details?.email || meta.email || "";
  const company = meta.company || "";
  const phone = session.customer_details?.phone || "";
  const project = meta.project || "";
  const dateLabel = formatDateFr(date);

  let firstName = meta.firstName || "";
  let lastName = meta.lastName || "";
  if (!firstName && !lastName) {
    const parts = String(meta.name || "").split(" ").filter(Boolean);
    firstName = parts.shift() || "";
    lastName = parts.join(" ");
  }
  const fullName =
    [firstName, lastName].filter(Boolean).join(" ") || meta.name || "Client";

  const fixedMeet = process.env.MEET_LINK || "";
  const description = [
    `Client : ${fullName}`,
    email ? `Email : ${email}` : "",
    company ? `Entreprise : ${company}` : "",
    phone ? `Téléphone : ${phone}` : "",
    "",
    `Journée du ${dateLabel}`,
    fixedMeet ? `Visio : ${fixedMeet}` : "",
    `Paiement Stripe : ${session.id}`,
    "Montant : 690 €",
  ]
    .filter(Boolean)
    .join("\n");

  let eventId = meta.calendarEventId;
  let calEvent = eventId ? await getEvent(eventId).catch(() => null) : null;
  if (calEvent?.status === "cancelled") calEvent = null;

  if (!calEvent) {
    calEvent = await createEvent({
      date,
      summary: `Jour J — ${fullName}`,
      description,
      status: "confirmed",
      sessionId: session.id,
    });
    eventId = calEvent.id;
  } else {
    const existing = calEvent.extendedProperties?.private || {};
    if (existing.hqEmailSent === "1" && existing.hqAdminNotified === "1") {
      return;
    }
    calEvent = await patchEvent(eventId, {
      summary: `Jour J — ${fullName}`,
      description,
      extendedProperties: {
        private: {
          ...existing,
          hqStatus: "confirmed",
          hqSessionId: session.id,
        },
      },
    });
  }

  const flags = { ...(calEvent.extendedProperties?.private || {}) };
  const meetLink = meetLinkFromEvent(calEvent) || fixedMeet;

  if (flags.hqAdminNotified !== "1") {
    await sendAdminNotification({
      firstName,
      lastName,
      email,
      phone,
      dateLabel,
      company,
      project,
      sessionId: session.id,
    });
    flags.hqAdminNotified = "1";
    await patchEvent(eventId, { extendedProperties: { private: flags } });
  }

  if (email && flags.hqEmailSent !== "1") {
    const sent = await sendConfirmation({
      to: email,
      name: firstName || fullName,
      date,
      meetLink,
    });
    if (sent) {
      flags.hqEmailSent = "1";
      await patchEvent(eventId, { extendedProperties: { private: flags } });
    }
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée." });
  }
  if (!stripe || !webhookSecret) {
    console.error("[stripe-webhook] configuration Stripe incomplète");
    return res.status(500).json({ error: "Webhook non configuré." });
  }

  let event;
  try {
    const raw = await readRawBody(req);
    event = stripe.webhooks.constructEvent(
      raw.toString("utf8"),
      req.headers["stripe-signature"],
      webhookSecret
    );
  } catch (error) {
    console.error("[stripe-webhook] signature invalide", error.message);
    return res.status(400).send("Webhook Error");
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      if (session.payment_status === "paid") {
        await confirmSession(session);
      }
    } else if (event.type === "checkout.session.expired") {
      const eventId = event.data.object.metadata?.calendarEventId;
      if (eventId) await deleteEvent(eventId).catch(() => {});
    }
    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("[stripe-webhook] traitement échoué", error);
    return res.status(500).json({ error: "Traitement échoué." });
  }
}
