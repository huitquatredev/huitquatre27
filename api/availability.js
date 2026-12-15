import { getAvailableDates, parisMonth } from "./_google.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Méthode non autorisée." });
  }

  const month = String(req.query?.month || parisMonth());
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ error: "Mois invalide." });
  }

  try {
    const dates = await getAvailableDates(month);
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ month, dates });
  } catch (error) {
    console.error("[availability]", error);
    return res.status(500).json({ error: "Disponibilités indisponibles." });
  }
}
