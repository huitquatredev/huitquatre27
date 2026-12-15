export interface OfferIncluded {
  title: string
  desc: string
}

export interface OfferTier {
  name: string
  href: string
  pitch: string
  price: string
  note: string
  cta: string
  highlights: string[]
}

// Source unique : prix et contenus partagés entre la homepage et les pages /jour-j et /complet
export const offer = {
  price: "1 990 €",
  installments: "4 × 497,50 € sans frais",
  included: [
    {
      title: "Rebranding",
      desc: "On part de votre existant qu'on améliore, ou on crée l'identité de zéro : logo, palette, typographies."
    },
    {
      title: "Design",
      desc: "Carrousel 3D, loader animé, micro-interactions : la finition de ce site, appliquée au vôtre. 3 allers-retours inclus."
    },
    {
      title: "Pages sans surcoût",
      desc: "Autant de pages que nécessaire, sans surcoût. Storyblok inclut 20 000 contenus sur le plan gratuit (tous ne sont pas des pages), largement de quoi voir venir."
    },
    {
      title: "SEO technique",
      desc: "Sémantique, performance ~100, sitemap. L'expertise et les bonnes pratiques viennent de notre partenaire <a href=\"https://annmof.fr\" target=\"_blank\" rel=\"noopener\">annmof</a>."
    },
    {
      title: "CMS Storyblok",
      desc: "Modifiez textes, photos et pages vous-même, sans coder."
    },
    {
      title: "Formulaire de contact",
      desc: "Inclus dans l'offre de base, branché et testé."
    },
    {
      title: "Formation 1:1",
      desc: "Visio personnalisée + guide en ligne accessible depuis votre site."
    },
    {
      title: "Hébergement + maintenance",
      desc: "Inclus, sans limite de durée. Zéro frais récurrents."
    },
    {
      title: "Support humain",
      desc: "1 an, par email ou téléphone. Nous avons confiance, nos sites fonctionnent bien."
    },
    {
      title: "Textes et SEO éditorial",
      desc: "Création ou reprise des textes, cadrage éditorial et optimisation SEO. Le contenu fait partie du projet."
    },
    {
      title: "E-commerce et paiement",
      desc: "Bouton de paiement ou e-commerce complet : panier, stock, livraison, relances. Sans supplément."
    },
    {
      title: "Multilingue",
      desc: "Votre site dans une autre langue, sans surcoût."
    },
    {
      title: "Réservation en ligne",
      desc: "Planning, créneaux, rappels automatiques."
    },
    {
      title: "Fonctionnalité métier",
      desc: "Un besoin spécifique ? On l'intègre dans le projet."
    }
  ] as OfferIncluded[]
}

// Les deux formats présentés ensemble sur la homepage.
export const jourJ: OfferTier = {
  name: "Le Jour J",
  href: "/jour-j",
  pitch: "L'atelier d'une journée : vous apportez les contenus, on met le site en ligne.",
  price: "690 €",
  note: "Paiement en une fois.",
  cta: "Découvrir Le Jour J",
  highlights: [
    "Site en ligne le soir même",
    "CMS Storyblok inclus + guide",
    "Migration et redirections 301",
    "Sur vos comptes, zéro abonnement"
  ]
}

export const complet: OfferTier = {
  name: "Le Complet",
  href: "/complet",
  pitch: "Un projet sur 30 jours : rebranding, textes, design sur-mesure et suivi humain.",
  price: offer.price,
  note: `ou ${offer.installments}.`,
  cta: "Découvrir Le Complet",
  highlights: [
    "Branding / Rebranding : logo, couleurs, typographies",
    "Création des textes : copywriting et SEO",
    "Design sur-mesure, 3 allers-retours",
    "Tout inclus, même l'e-commerce",
    "Pages illimitées",
    "CMS Storyblok + formation 1:1",
    "Support humain 1 an"
  ]
}

export const tiers: OfferTier[] = [jourJ, complet]
