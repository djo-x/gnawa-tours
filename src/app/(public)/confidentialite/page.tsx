import type { Metadata } from "next";
import Link from "next/link";
import { getSiteContent } from "@/lib/content";
import { StatsSwitch } from "@/components/site/stats-switch";

export const metadata: Metadata = {
  title: "Confidentialité",
  description: "Les données que nous recevons, pourquoi, combien de temps, et vos droits.",
  alternates: { canonical: "/confidentialite" },
};

// Update this date whenever the text below changes.
const UPDATED = "17 décembre 2026";

export default async function PrivacyPage() {
  const { settings } = await getSiteContent();
  const name = settings.site_name;
  const contact = settings.contact_email ? (
    <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a>
  ) : (
    "WhatsApp, au numéro indiqué sur le site"
  );

  return (
    <main id="contenu" className="priv">
      <div className="wrap">
        <p>
          <Link href="/">← Retour au site</Link>
        </p>
        <h1>Confidentialité</h1>
        <p className="upd">Mise à jour le {UPDATED}</p>

        <p>
          {name} organise des voyages dans le Sahara algérien. Nous recevons très peu de données sur vous, et nous les
          utilisons uniquement pour répondre à vos demandes et améliorer le site. Nous ne les vendons pas et ne les
          partageons avec personne à des fins publicitaires. Ce texte s’applique aux visiteurs de l’Union européenne
          (règlement général sur la protection des données, RGPD) comme à ceux d’Algérie (loi n° 18-07 du 10 juin 2018).
        </p>

        <h2>Qui est responsable</h2>
        <p>
          {name}
          {settings.address ? `, ${settings.address}` : ""}. Pour toute question sur vos données : {contact}.
        </p>

        <h2>Quand vous demandez un voyage</h2>
        <p>
          Le formulaire « On part quand ? » nous transmet votre nom, votre numéro de téléphone, le voyage choisi, le
          nombre de voyageurs, la période souhaitée et le pays d’où la demande est envoyée (déduit du réseau, sans
          enregistrer votre adresse IP). Il ouvre ensuite WhatsApp avec votre message déjà écrit : c’est vous qui
          l’envoyez.
        </p>
        <ul>
          <li>
            <b>Pourquoi :</b> vous recontacter et préparer votre voyage, à votre demande (mesures précontractuelles).
          </li>
          <li>
            <b>Combien de temps :</b> au plus 3 ans après notre dernier échange, puis la demande est supprimée. Si vous
            voyagez avec nous, les informations nécessaires à la facturation sont gardées le temps exigé par la loi.
          </li>
          <li>
            <b>WhatsApp :</b> la conversation passe par WhatsApp (Meta), selon ses propres règles de confidentialité.
          </li>
        </ul>

        <h2>Statistiques de visite</h2>
        <p>
          Pour savoir quelles pages intéressent et d’où viennent nos visiteurs, nous comptons les visites avec notre
          propre outil, sans service extérieur. Il est conçu pour ne rien savoir de vous :
        </p>
        <ul>
          <li>aucun cookie, rien n’est enregistré dans votre navigateur ;</li>
          <li>
            votre adresse IP n’est jamais enregistrée. Elle sert seulement, au moment de la visite, à déduire le pays et
            la ville approximative, et à reconnaître une même visite pendant la journée grâce à une empreinte chiffrée
            dont la clé est détruite chaque jour : le lendemain, plus personne, nous compris, ne peut faire le lien ;
          </li>
          <li>
            nous enregistrons la page vue, le site d’où vous venez (son nom seulement), le type d’appareil, de navigateur
            et de système, la langue, le temps passé, jusqu’où vous descendez dans la page, et les clics sur les boutons
            Réserver et les liens de contact ;
          </li>
          <li>ces données ne servent qu’à nos statistiques, ne sont croisées avec aucune autre, et sont effacées au bout de 13 mois.</li>
        </ul>
        <p>
          Si votre navigateur envoie le signal Global Privacy Control ou Do Not Track, vous n’êtes pas compté. Vous
          pouvez aussi refuser ici, à tout moment :
        </p>
        <StatsSwitch />

        <h2>Hébergement</h2>
        <p>
          Le site est hébergé par Vercel Inc. (États-Unis) et ses données sont stockées chez Supabase. Ces prestataires
          agissent pour notre compte, sont tenus à la confidentialité et encadrent les transferts hors de l’Union
          européenne par les clauses contractuelles types de la Commission européenne. Les polices et la carte du site
          sont servies par le site lui-même : votre navigateur ne contacte aucun autre service tant que vous ne cliquez
          pas sur WhatsApp ou Instagram.
        </p>

        <h2>Vos droits</h2>
        <p>
          Vous pouvez nous demander d’accéder à vos données, de les corriger, de les effacer, d’en limiter l’usage ou
          de vous opposer à leur traitement, et, dans l’Union européenne, de les récupérer. Écrivez-nous ({contact}) :
          nous répondons sous un mois. Les statistiques étant anonymes, nous ne pouvons pas y retrouver vos visites.
        </p>
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir l’autorité de votre pays : en France
          la CNIL (<a href="https://www.cnil.fr" rel="noopener noreferrer">cnil.fr</a>), en Algérie l’Autorité
          nationale de protection des données à caractère personnel (ANPDP).
        </p>
      </div>
    </main>
  );
}
