import Stripe from "stripe";
import {
  createEvent,
  deleteEvent,
  formatDateFr,
  isDateAvailable,
} from "./_google.js";

const PRICE_CENTS = 69000;
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

function parseBody(req) {
  let body = req.body || {};
  if (typeof body === "string") {
    try {
      body = JSON.parse(body || "{}");
    } catch {
      body = {};
    }
  }
  return body;
}

export function getOrigin(req) {
  const forwarded = req.headers["x-forwarded-proto"];
  const protoHeader = forwarded ? String(forwarded).split(",")[0].trim() : "";
  const host =
    req.headers["x-forwarded-host"] ||
    req.headers.host ||
    "www.huitquatre.fr";
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(String(host));
  const proto = protoHeader || (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée." });
  }

  const { date, firstName, lastName, email, company, message, _gotcha } = parseBody(req);

  // Honeypot : les bots remplissent le champ invisible → faux succès.
  if (_gotcha) return res.status(200).json({ ok: true });

  if (!stripe) {
    console.error("[booking] STRIPE_SECRET_KEY manquant");
    return res.status(500).json({ error: "Paiement non configuré." });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) {
    return res.status(400).json({ error: "Date invalide." });
  }

  const first = String(firstName || "").trim().slice(0, 100);
  const last = String(lastName || "").trim().slice(0, 100);
  if (!first || !last || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
    return res.status(400).json({ error: "Prénom, nom et email valide requis." });
  }

  try {
    if (!(await isDateAvailable(date))) {
      return res.status(409).json({ error: "Cette date n'est plus disponible." });
    }

    const label = formatDateFr(date);
    const clientName = `${first} ${last}`.trim().slice(0, 200);
    const clientCompany = company ? String(company).trim().slice(0, 200) : "";
    const project = message ? String(message).trim().slice(0, 500) : "";

    // Bloque la date pendant le paiement (le webhook la libère si la session expire).
    // L'ID déterministe empêche deux réservations simultanées sur la même date.
    let hold;
    try {
      hold = await createEvent({
        date,
        summary: `Jour J — en attente de paiement (${clientName})`,
        description: [
          `Client : ${clientName}`,
          `Email : ${email}`,
          clientCompany ? `Entreprise : ${clientCompany}` : "",
          message ? `\n${String(message).slice(0, 2000)}` : "",
          "",
          "Réservation en attente de paiement Stripe.",
        ]
          .filter(Boolean)
          .join("\n"),
        status: "pending",
      });
    } catch (error) {
      if (String(error.message).includes("409")) {
        return res.status(409).json({ error: "Cette date n'est plus disponible." });
      }
      throw error;
    }

    let session;
    try {
      session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: String(email),
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "eur",
              unit_amount: PRICE_CENTS,
              product_data: {
                name: "Le Jour J — création ou migration",
                description: `Journée du ${label}`,
              },
            },
          },
        ],
        metadata: {
          date,
          calendarEventId: hold.id,
          firstName: first,
          lastName: last,
          name: clientName,
          email: String(email),
          company: clientCompany,
          project,
        },
        success_url: `${getOrigin(req)}/jour-j/merci?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${getOrigin(req)}/jour-j#reserver`,
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        locale: "fr",
        phone_number_collection: { enabled: true },
      });
    } catch (error) {
      await deleteEvent(hold.id).catch(() => {});
      throw error;
    }

    return res.status(200).json({ url: session.url });
  } catch (error) {
    console.error("[booking]", error);
    return res.status(500).json({
      error: "Réservation indisponible pour le moment. Réessayez ou écrivez-nous.",
    });
  }
}
