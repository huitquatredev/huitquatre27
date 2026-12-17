import { offer } from "./offre";

export interface FaqItem {
  q: string;
  a: string;
}

// Source unique : homepage (teaser), page /faq (tout), page /complet (prix)
export const generalFaq: FaqItem[] = [
  {
    q: "Le site m'appartient-il vraiment ?",
    a: "Oui, par construction : tout est créé <strong>directement sur vos comptes</strong> — votre GitHub, votre Storyblok, votre registrar, votre hébergeur. <strong>Rien n'a besoin de vous être remis</strong>, et il n'y a aucun départ à organiser : c'est chez vous dès le premier jour.",
  },
  {
    q: "Y a-t-il des frais récurrents ?",
    a: "Non, aucun abonnement dans les deux formats. <strong>Le Jour J — 690 € en une fois</strong> : le site tourne sur vos comptes, avec les plans gratuits, donc zéro frais récurrent. <strong>Le Complet — 1 990 € en une fois</strong>, ou 4 × 497,50 € sans frais : hébergement et maintenance inclus, <strong>sans limite de durée</strong>, et 1 an de support humain. Dans les deux cas, seul le nom de domaine reste à votre charge (~15 €/an). Si vous ajoutez un e-commerce ou un bouton de paiement au Complet, seuls les frais Stripe s'ajoutent (1,5 % + 0,25 € par transaction). La bande passante (~100 Go/mois) et les 20 000 contenus Storyblok couvrent largement un site vitrine ; au-delà, on fait évoluer l'architecture ensemble.",
  },
  {
    q: "Puis-je modifier mon site moi-même ?",
    a: "Oui, <strong>sans coder</strong> : vous <strong>créez de nouvelles pages</strong> ET modifiez celles qui existent — réorganisez les blocs, ajoutez ou supprimez des sections, changez textes et photos. Formation en visio et <strong>guide sur-mesure</strong> écrit pour votre site (pas une doc générique) inclus pour partir autonome.",
  },
  {
    q: "En combien de temps mon site est-il en ligne ?",
    a: "<strong>Le Jour J : une journée.</strong> On ouvre les comptes à 9 h, le site est en ligne à 18 h. <strong>Le Complet : 30 jours</strong> dès la mise en route — comptes créés ensemble, 3 semaines de design et développement avec <strong>3 allers-retours</strong>, puis formation, audits et lancement.",
  },
  {
    q: "Et si je veux changer de prestataire ?",
    a: "C'est simple : tout étant <strong>déjà sur vos comptes</strong>, il suffit d'y inviter quelqu'un d'autre. <strong>Pas de migration</strong>, pas de rachat, pas de pénalité — ni de prise d'otage possible.",
  },
  {
    q: "Pourquoi pas WordPress ?",
    a: "Mises à jour, failles de sécurité, conflits de plugins, frais récurrents : WordPress demande un entretien permanent. Un site statique supprime ces problèmes à la racine — <strong>rien à pirater, rien à mettre à jour</strong>. Le comparatif chiffré est dans <a href=\"/comment-creer-site-internet\">le guide pour créer un site internet</a>.",
  },
  {
    q: "Mon site sera-t-il visible sur Google ?",
    a: "Le SEO technique est inclus : chargement <strong>quasi instantané</strong>, structure propre, sitemap, <strong>balises schema</strong> automatiques pour les besoins courants — et sur-mesure pour les besoins spécifiques. C'est la base saine sur laquelle votre contenu peut se classer.",
  },
  {
    q: "Que se passe-t-il après la mise en ligne ?",
    a: "Vous êtes suivi : <strong>support pendant 1 an</strong>, hébergement et maintenance inclus. Et grâce au CMS, le quotidien (textes, photos, pages) se fait <strong>sans nous</strong>.",
  },
];

export const prixFaq: FaqItem[] = [
  {
    q: "Pourquoi un prix fixe et pas un devis ?",
    a: "Parce que la prestation est cadrée : rebranding, design, 30 jours, formation. Le <strong>prix fixe</strong> supprime la négociation et les mauvaises surprises, des deux côtés. Au-delà du cadre, le <strong>sur-mesure</strong> prend le relais. Le <a href=\"/devis-site-internet\">détail du devis</a> est chiffré ligne par ligne.",
  },
  {
    q: "Puis-je payer en plusieurs fois ?",
    a: `Oui : ${offer.price} en une fois, ou <strong>${offer.installments}</strong>. Sans organisme de crédit.`,
  },
  {
    q: "Y a-t-il vraiment zéro frais récurrents ?",
    a: "Oui pour tout ce qui nous concerne : <strong>hébergement, maintenance</strong> (il n'y en a pas sur du statique). Restent à votre charge : le <strong>nom de domaine</strong> (~15 €/an) et les limites généreuses de l'offre — bande passante jusqu'à <strong>100 Go/mois</strong> (de l'ordre du million de visites mensuelles pour un site de cette légèreté), <strong>20 000 contenus</strong> Storyblok. Si vous ajoutez un e-commerce ou un bouton de paiement, seuls les frais Stripe s'ajoutent (1,5 % + 0,25 € par transaction). Au-delà, on fait évoluer l'architecture ensemble.",
  },
  {
    q: "Et si mon projet ne rentre pas dans l'offre ?",
    a: "L'offre couvre déjà l'essentiel : e-commerce, multilingue, réservation et fonctionnalité métier compris. Pour un cas vraiment spécifique, écrivez-nous : <strong>devis sur-mesure</strong>, même exigence.",
  },
  {
    q: "Que se passe-t-il après la mise en ligne ?",
    a: "<strong>Support humain pendant 1 an</strong>, par email ou téléphone. Et le quotidien (textes, photos, pages) se fait <strong>sans nous</strong>, grâce au CMS et à votre formation.",
  },
];

export const jourJFaq: FaqItem[] = [
  {
    q: "Peut-on vraiment avoir un site en ligne en une journée ?",
    a: "Oui. C'est le principe du Jour J : créer un site vitrine rapidement, sans dossier à préparer des semaines à l'avance. On ouvre les comptes à 9 h, on construit le site dans la journée et il est en ligne avant 18 h. Vous apportez les contenus (textes, photos, logo) et un seul décideur reste disponible. Si les contenus ne sont pas prêts, on part de faux texte que vous remplacez dans le CMS — ou on reporte la date sans frais.",
  },
  {
    q: "Mon site fait 1 500 pages, c'est possible ?",
    a: "Je peux faire ce qui rentre dans une journée. Si c'est 1 500 fois la même page (un modèle, des fiches, des annonces), oui, si les contenus sont structurés. Si les 1 500 pages sont toutes différentes, ça ne passera pas — mais je peux en faire une partie, et vous finirez l'intégration vous-même dans le CMS.",
  },
  {
    q: "Je n'ai aucun contenu, vous pouvez l'écrire ?",
    a: "Non, pas dans ce format. On part de faux texte (lorem ipsum) : la structure et le design sont en place, et vous remplacez les textes dans le CMS. La rédaction fait partie du <a href=\"/complet\">Complet</a>.",
  },
  {
    q: "Et si je veux des modifications après la journée ?",
    a: "Vous les faites vous-même dans le CMS, c'est prévu pour. Si vous préférez être accompagné, l'assistance est à <strong>90 € / 30 min</strong>, sans abonnement ni reconduction.",
  },
  {
    q: "Pourquoi 690 € et pas 1 990 € ?",
    a: "Parce que ce n'est pas le même produit. Le Jour J, c'est un atelier d'un jour : pas de rebranding, pas de support, pas de projet sur 30 jours. <a href=\"/complet\">Le Complet</a>, c'est le site qui vous ressemble, avec l'accompagnement et la tranquillité en plus.",
  },
];
