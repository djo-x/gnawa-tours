-- Gnaoua Tours: content of the new site (hero, 3 trips from the PDFs, 7 sections, settings, photos).
-- Run ONCE, after 010_redesign.sql and after the new site is deployed. Running it again overwrites edits made in the admin.
-- Photos are served by the site itself from public/images/desert/.
BEGIN;

-- Keep a copy of the old content
CREATE SCHEMA IF NOT EXISTS backup_redesign;
REVOKE ALL ON SCHEMA backup_redesign FROM PUBLIC;
CREATE TABLE IF NOT EXISTS backup_redesign.hero_settings AS TABLE public.hero_settings;
CREATE TABLE IF NOT EXISTS backup_redesign.programs AS TABLE public.programs;
CREATE TABLE IF NOT EXISTS backup_redesign.dynamic_sections AS TABLE public.dynamic_sections;
CREATE TABLE IF NOT EXISTS backup_redesign.site_settings AS TABLE public.site_settings;

-- Old trips and sections are hidden, not deleted, so existing bookings keep their trip
UPDATE programs SET is_published = false;
UPDATE dynamic_sections SET is_visible = false;

UPDATE hero_settings SET headline = 'Le Sahara algérien, du lever aux étoiles',
  subheadline = 'Circuits en 4x4, oasis et treks avec des guides touaregs, au départ d’Alger.',
  cta_text = 'Choisir mon voyage',
  background_image = NULL,
  overlay_opacity = 0.45;
INSERT INTO hero_settings (headline, subheadline, cta_text, background_image, overlay_opacity)
SELECT 'Le Sahara algérien, du lever aux étoiles', 'Circuits en 4x4, oasis et treks avec des guides touaregs, au départ d’Alger.', 'Choisir mon voyage', NULL, 0.45
WHERE NOT EXISTS (SELECT 1 FROM hero_settings);

INSERT INTO programs (slug, title, description, duration, start_date, end_date, price_eur, price_dzd, difficulty, highlights, itinerary, gallery_urls, cover_image, facts, notice, included, packing, faq, latitude, longitude, display_order, is_published)
VALUES ('tadrart-rouge',
  'Tadrart Rouge',
  'Falaises de grès rouge, arches naturelles et dunes aux teintes changeantes, au sud-est de Djanet.
Entre falaises de grès rouge, arches naturelles et dunes aux teintes changeantes, cette région au sud-est de Djanet offre une immersion désertique inoubliable.
Découvrez des peintures et gravures préhistoriques de plus de 12 000 ans, témoins des anciens habitants et de la faune du Sahara. Un monde de silence et de beauté brute, où les horizons semblent infinis.',
  '6 jours / 5 nuits',
  NULL,
  NULL,
  NULL,
  NULL,
  'easy',
  ARRAY['Coucher de soleil à Tin Merzouga', 'Canyon d’In Djaren', 'Gravure « La vache qui pleure »', 'Peintures de plus de 12 000 ans']::text[],
  '[{"day":1,"title":"Arrivée et transfert","description":"Accueil par l’équipe locale, transfert vers le bivouac\nPetit déjeuner et visite du marché pour acheter un chèche\nDépart en 4x4 vers la Tadrart\nDéjeuner en route","night":"Dîner et bivouac à Oued El Beridj","image":"/images/desert/guides.webp"},{"day":2,"title":"Exploration de Oued El Beridj","description":"Petit déjeuner\nExploration de la région\nDéjeuner, puis départ vers Moul N’Aga","night":"Dîner et bivouac","image":"/images/desert/towers.webp"},{"day":3,"title":"Tin Merzouga et coucher du soleil","description":"Départ via Tamezguida, In Djaren, Ouan Zaouatene\nDéjeuner sur le chemin\nArrivée à Tin Merzouga pour le coucher du soleil sur la dune","night":"Dîner et bivouac","image":"/images/desert/camels.webp"},{"day":4,"title":"Erg Tin Merzouga et Idoukal","description":"Petit déjeuner et exploration matinale\nDéjeuner à Idoukal","night":"Dîner et bivouac","image":"/images/desert/walker.webp"},{"day":5,"title":"Canyon d’In Djaren","description":"Petit déjeuner, départ vers Ouan n’Aguen\nDécouverte du canyon d’In Djaren après le déjeuner","night":"Dîner et bivouac à Tissetteka","image":"/images/desert/acacia.webp"},{"day":6,"title":"Tassili d’Imaharatene et retour","description":"Petit déjeuner\nTraversée du Tassili d’Imaharatene et Tegharghart (« La vache qui pleure »)\nDéjeuner, visite de Djanet et de son marché artisanal","night":"Dîner et transfert à l’aéroport","image":"/images/desert/petro.webp"}]'::jsonb,
  ARRAY['/images/desert/dune.webp', '/images/desert/man.webp', '/images/desert/towers.webp', '/images/desert/walker.webp', '/images/desert/camels.webp', '/images/desert/dunes.webp']::text[],
  '/images/desert/dune.webp',
  '[{"label":"Transport","value":"4x4 avec guides locaux"},{"label":"Nuits","value":"Bivouac sous tente"},{"label":"Vol","value":"Alger, Djanet inclus"}]'::jsonb,
  NULL,
  ARRAY['Billet d’avion Alger, Djanet, Alger', 'Tous les transferts', 'Transport en 4x4 tout-terrain', 'Hébergement en bivouac ou lodges selon le programme', 'Pension complète, cuisine locale préparée sur place', 'Guides locaux expérimentés pour chaque sortie', 'Sites naturels, culturels et historiques', 'Animations authentiques pour toute la famille']::text[],
  ARRAY['Sac de couchage chaud (non fourni)', 'Lampe frontale et piles de rechange', 'Chaussures de marche confortables', 'Vêtements pour la chaleur du jour et la fraîcheur de la nuit', 'Chapeau, foulard, lunettes de soleil', 'Crème solaire et baume à lèvres', 'Petite pharmacie personnelle', 'Gourde ou bouteille réutilisable', 'Produits d’hygiène biodégradables', 'Appareil photo, batteries et cartes mémoire', 'Petit sac à dos pour les excursions']::text[],
  '[{"q":"Comment se passent les nuits ?","a":"Vous dormez en bivouac sous tente, au cœur du désert saharien. Il fait froid après le coucher du soleil : prévoyez des vêtements chauds."},{"q":"Dois-je apporter un sac de couchage ?","a":"Oui. Le matelas et les couvertures sont fournis, mais votre sac de couchage apporte plus de confort."},{"q":"Quelle est la taille des groupes ?","a":"Les départs se font en petits groupes afin de garantir confort, sécurité et convivialité."},{"q":"Quels vêtements prévoir ?","a":"Des habits légers pour la journée et plus chauds pour le soir (pull ou polaire). N’oubliez pas casquette ou chapeau, crème solaire et lunettes de soleil."},{"q":"Comment sont organisés les repas ?","a":"Nos cuisiniers touaregs préparent chaque jour des repas variés et généreux, avec des spécialités locales."},{"q":"Qu’en est-il de la sécurité ?","a":"Le circuit est encadré par des guides touaregs expérimentés, exclusivement dans des zones sécurisées."},{"q":"Puis-je utiliser mon téléphone et avoir Internet ?","a":"La couverture réseau est limitée. Certaines zones ne disposent pas d’Internet."},{"q":"Et pour les sanitaires ?","a":"En pleine nature, comme dans la plupart des expéditions. Merci de ne laisser aucune trace."}]'::jsonb,
  24.2929,
  10.9334,
  1,
  true)
ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, duration = EXCLUDED.duration, start_date = EXCLUDED.start_date, end_date = EXCLUDED.end_date, price_eur = EXCLUDED.price_eur, price_dzd = EXCLUDED.price_dzd, difficulty = EXCLUDED.difficulty, highlights = EXCLUDED.highlights, itinerary = EXCLUDED.itinerary, gallery_urls = EXCLUDED.gallery_urls, cover_image = EXCLUDED.cover_image, facts = EXCLUDED.facts, notice = EXCLUDED.notice, included = EXCLUDED.included, packing = EXCLUDED.packing, faq = EXCLUDED.faq, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, display_order = EXCLUDED.display_order, is_published = EXCLUDED.is_published;

INSERT INTO programs (slug, title, description, duration, start_date, end_date, price_eur, price_dzd, difficulty, highlights, itinerary, gallery_urls, cover_image, facts, notice, included, packing, faq, latitude, longitude, display_order, is_published)
VALUES ('ihrir',
  'Ihrir',
  'Une vallée verdoyante entre falaises et dunes : gueltas d’eau claire, palmiers-dattiers et gravures rupestres.
Au cœur du Tassili n’Ajjer, Ihrir est une vallée verdoyante nichée entre falaises majestueuses et dunes du Sahara. Son oued serpente parmi les palmiers-dattiers et les tamaris, offrant des gueltas d’eau douce d’une rare beauté.
Classée zone humide d’importance internationale, l’oasis abrite aussi des gravures et peintures rupestres plurimillénaires, témoins d’une vie ancienne et d’une faune aujourd’hui disparue.',
  '5 jours / 4 nuits',
  NULL,
  NULL,
  NULL,
  NULL,
  'moderate',
  ARRAY['Guelta d’Issendilène', 'Arche de Tikoubaouine', 'Village et oued d’Ihrir', 'Gravures de Tigharghart']::text[],
  '[{"day":1,"title":"Arrivée et transfert","description":"Accueil par l’équipe locale, transfert vers le bivouac\nPetit déjeuner et visite du marché pour acheter un chèche\nDépart en 4x4 vers Tikoubaouine\nDéjeuner en route","night":"Bivouac","image":"/images/desert/guides.webp"},{"day":2,"title":"Tikoubaouine","description":"Réveil tôt pour débuter le circuit, départ en 4x4 vers Tikoubaouine\nDécouverte de l’arche naturelle et des paysages rocheux sculptés par le vent et le sable\nInstallation du bivouac en fin d’après-midi","night":"Dîner préparé sur place, nuit sous tente d’expédition","image":"/images/desert/dunes.webp"},{"day":3,"title":"Issendilène","description":"Petit déjeuner copieux, départ en 4x4 vers Issendilène\nTrek d’environ deux heures le long du majestueux canyon\nDécouverte de la célèbre guelta d’Issendilène, point d’eau emblématique du Tassili\nInstallation du bivouac en fin de journée","night":"Dîner et nuit sous tente en pleine nature","image":"/images/desert/swim.webp"},{"day":4,"title":"Idharen et Ihrir","description":"Départ en 4x4 vers Idharen pour admirer les falaises\nPause déjeuner sur le parcours\nRoute vers le village d’Ihrir, célèbre pour son calme, son grand oued et sa végétation luxuriante","night":"Dîner et nuit sous tente","image":"/images/desert/palms.webp"},{"day":5,"title":"Tigharghart et retour à Djanet","description":"Départ en 4x4 vers Tigharghart\nVisite de la gravure légendaire « Les vaches qui pleurent »\nPause déjeuner sur le site\nRetour à Djanet, marché local et artisanat traditionnel\nInstallation à l’auberge pour se doucher et se reposer","night":"Dernier dîner aux alentours de l’aéroport","image":"/images/desert/petro.webp"}]'::jsonb,
  ARRAY['/images/desert/guelta.webp', '/images/desert/swim.webp', '/images/desert/palms.webp', '/images/desert/acacia.webp', '/images/desert/petro.webp', '/images/desert/group.webp']::text[],
  '/images/desert/guelta.webp',
  '[{"label":"Transport","value":"4x4 et 2 h de marche"},{"label":"Nuits","value":"Bivouac sous tente"},{"label":"Vol","value":"Alger, Djanet inclus"}]'::jsonb,
  NULL,
  ARRAY['Billet d’avion Alger, Djanet, Alger', 'Tous les transferts', 'Transport en 4x4 tout-terrain', 'Hébergement en bivouac ou lodges selon le programme', 'Pension complète, cuisine locale préparée sur place', 'Guides locaux expérimentés pour chaque sortie', 'Sites naturels, culturels et historiques', 'Activités et animations authentiques']::text[],
  ARRAY['Sac de couchage chaud (non fourni)', 'Lampe frontale et piles de rechange', 'Chaussures de marche confortables', 'Vêtements pour la chaleur du jour et la fraîcheur de la nuit', 'Chapeau, foulard, lunettes de soleil', 'Crème solaire et baume à lèvres', 'Petite pharmacie personnelle', 'Gourde ou bouteille réutilisable', 'Produits d’hygiène biodégradables', 'Appareil photo, batteries et cartes mémoire', 'Petit sac à dos pour les excursions']::text[],
  '[{"q":"Comment se passent les nuits ?","a":"Vous dormez en bivouac sous tente, au cœur du désert saharien. Il fait froid après le coucher du soleil : prévoyez des vêtements chauds."},{"q":"Dois-je apporter un sac de couchage ?","a":"Oui. Le matelas et les couvertures sont fournis, mais votre sac de couchage apporte plus de confort."},{"q":"Quelle est la taille des groupes ?","a":"Les départs se font en petits groupes afin de garantir confort, sécurité et convivialité."},{"q":"Quels vêtements prévoir ?","a":"Des habits légers pour la journée et plus chauds pour le soir (pull ou polaire). N’oubliez pas casquette ou chapeau, crème solaire et lunettes de soleil."},{"q":"Comment sont organisés les repas ?","a":"Nos cuisiniers touaregs préparent chaque jour des repas variés et généreux, avec des spécialités locales."},{"q":"Qu’en est-il de la sécurité ?","a":"Le circuit est encadré par des guides touaregs expérimentés, exclusivement dans des zones sécurisées."},{"q":"Puis-je utiliser mon téléphone et avoir Internet ?","a":"La couverture réseau est limitée. Certaines zones ne disposent pas d’Internet."},{"q":"Et pour les sanitaires ?","a":"En pleine nature, comme dans la plupart des expéditions. Merci de ne laisser aucune trace."}]'::jsonb,
  25.41,
  8.41,
  2,
  true)
ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, duration = EXCLUDED.duration, start_date = EXCLUDED.start_date, end_date = EXCLUDED.end_date, price_eur = EXCLUDED.price_eur, price_dzd = EXCLUDED.price_dzd, difficulty = EXCLUDED.difficulty, highlights = EXCLUDED.highlights, itinerary = EXCLUDED.itinerary, gallery_urls = EXCLUDED.gallery_urls, cover_image = EXCLUDED.cover_image, facts = EXCLUDED.facts, notice = EXCLUDED.notice, included = EXCLUDED.included, packing = EXCLUDED.packing, faq = EXCLUDED.faq, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, display_order = EXCLUDED.display_order, is_published = EXCLUDED.is_published;

INSERT INTO programs (slug, title, description, duration, start_date, end_date, price_eur, price_dzd, difficulty, highlights, itinerary, gallery_urls, cover_image, facts, notice, included, packing, faq, latitude, longitude, display_order, is_published)
VALUES ('sefar',
  'Sefar',
  'Un trek sur le plateau du Tassili, parmi l’un des plus grands ensembles d’art rupestre au monde.
Dans cet univers minéral unique, les falaises monumentales, les passages secrets et les œuvres rupestres millénaires racontent l’histoire des premiers peuples du Sahara.
Un voyage fascinant à travers le temps, où chaque roche semble garder le souvenir d’un monde disparu. L’un des sites les plus mystérieux et spectaculaires du désert algérien.',
  '7 jours / 6 nuits',
  NULL,
  NULL,
  NULL,
  NULL,
  'expert',
  ARRAY['Sefar Noir et Sefar Blanc', 'Vallée des cyprès millénaires', 'Falaises d’Idjabbaren', 'Fresques de Tin Tazrift']::text[],
  '[{"day":1,"title":"Alger, Djanet, aux portes du Tassili","description":"Arrivée à Djanet et accueil par notre équipe locale\nTransfert vers le pied du Tassili n’Ajjer\nInstallation du bivouac et découverte des paysages sahariens\nPréparation de l’expédition avec l’équipe et les mules","night":"Nuit en bivouac au pied du Tassili","image":"/images/desert/caravan.webp"},{"day":2,"title":"Plateau de Tamrit","description":"Ascension du plateau du Tassili n’Ajjer\nTraversée de paysages rocheux spectaculaires\nDécouverte de la vallée des cyprès millénaires\nVisite des gravures rupestres de Tin Zoumitek\nArrivée au plateau de Tamrit","night":"Nuit en bivouac à Tamrit","image":"/images/desert/trek.webp"},{"day":3,"title":"Cap sur Sefar","description":"Randonnée à travers le plateau du Tassili n’Ajjer\nDépart vers le site mythique de Sefar\nL’un des plus grands ensembles d’art rupestre au monde\nExploration de Sefar Noir (Sefar Al-Aswad) et de ses gravures mystiques\nInstallation du camp sur site","night":"Nuit en bivouac à Sefar","image":"/images/desert/dawn.webp"},{"day":4,"title":"Sefar Blanc, Tin Tazrift, Tiswar","description":"Découverte de Sefar Al-Abyad (Sefar Blanc) et de ses fresques rupestres\nExploration des sites de Tin Tazrift et Tin Tafriest\nRandonnée à travers des paysages sculptés par le temps\nArrivée à Tiswar et installation du camp","night":"Nuit en bivouac à Tiswar","image":"/images/desert/art.webp"},{"day":5,"title":"De Tiswar à In Alaghadmen","description":"Départ de Tiswar et traversée du plateau\nMarche à travers des paysages vierges et sauvages\nDécouverte d’arches naturelles et de gravures isolées\nImmersion dans le silence total du désert\nArrivée et installation du camp à In Alaghadmen","night":"Nuit en bivouac en pleine nature","image":"/images/desert/dusk.webp"},{"day":6,"title":"D’In Alaghadmen à Idjabbaren","description":"Trek à travers les grandes étendues du Tassili n’Ajjer\nArrivée à Idjabbaren et découverte de ses falaises impressionnantes\nExploration de sites d’art rupestre remarquablement conservés\nDerniers panoramas du plateau","night":"Dernière nuit en bivouac sur le plateau","image":"/images/desert/cliff.webp"},{"day":7,"title":"Descente vers Djanet","description":"Descente du plateau vers la vallée du Wadi Agum\nPassage par le col d’Aqabat Idjabbaren\nTransfert en véhicule vers Djanet\nVisite du marché local et de la gravure « La Vache qui pleure »","night":"Dîner et transfert à l’aéroport","image":"/images/desert/petro.webp"}]'::jsonb,
  ARRAY['/images/desert/trek.webp', '/images/desert/dawn.webp', '/images/desert/art.webp', '/images/desert/cliff.webp', '/images/desert/dusk.webp', '/images/desert/caravan.webp']::text[],
  '/images/desert/trek.webp',
  '[{"label":"Vol","value":"Alger, Djanet inclus"},{"label":"Marche","value":"20 à 30 km par jour"},{"label":"Dénivelé","value":"Environ +700 m"},{"label":"Bagages","value":"Portés par les mules"},{"label":"Encadrement","value":"Guides touaregs locaux"}]'::jsonb,
  'Réservé aux personnes en excellente condition physique, habituées aux efforts en milieu isolé.',
  ARRAY['Billet d’avion Alger, Djanet, Alger', 'Assurance voyage', 'Tous les transferts entre l’aéroport et le désert', 'Transport en 4x4 et logistique de l’expédition', 'Encadrement par des guides touaregs locaux', 'Pension complète, repas préparés sur place', 'Bivouac au cœur du Tassili n’Ajjer', 'Animations et ambiance en soirée']::text[],
  ARRAY['Chaussures de marche confortables', 'Vêtements chauds pour les nuits fraîches', 'Tenues légères et respirantes pour la journée', 'Chèche, foulard ou protection de tête (possible sur place)', 'Lunettes de soleil et crème solaire', 'Lampe frontale ou de poche, avec piles', 'Batterie externe', 'Gourde réutilisable', 'Sac à dos pour les excursions journalières', 'Sac de couchage (fortement recommandé)', 'Articles de toilette et serviette', 'Petite pharmacie personnelle', 'En option : appareil photo, petit coussin de voyage']::text[],
  '[{"q":"Où dormons-nous ?","a":"En bivouac sous tente, au cœur du Tassili n’Ajjer, dans un cadre naturel exceptionnel sous les étoiles."},{"q":"Faut-il apporter un sac de couchage ?","a":"Oui, recommandé. Matelas et couvertures sont fournis, mais le sac de couchage apporte plus de confort."},{"q":"Comment sont les repas ?","a":"Des repas chauds, variés et généreux préparés par notre équipe locale touarègue."},{"q":"Quel est le niveau du trek ?","a":"Difficile à très exigeant, réservé aux personnes en excellente condition physique, habituées à la marche en terrain isolé."},{"q":"Y a-t-il du réseau ou Internet ?","a":"Non. Sefar est totalement hors réseau, une véritable déconnexion du monde."},{"q":"Comment se passent les sanitaires ?","a":"En pleine nature, dans le respect total de l’environnement. Aucun impact laissé sur les sites."},{"q":"Fait-il froid la nuit ?","a":"Oui, les températures chutent fortement après le coucher du soleil. Prévoir des vêtements chauds."},{"q":"Peut-on prendre des photos ?","a":"Oui, sans flash et sans contact avec les peintures rupestres, qui sont strictement protégées."},{"q":"Qu’est-ce qui rend Sefar unique ?","a":"C’est l’une des plus grandes galeries d’art rupestre au monde, accessible uniquement aux voyageurs prêts à vivre une aventure rare et hors du temps."}]'::jsonb,
  24.687,
  9.651,
  3,
  true)
ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, duration = EXCLUDED.duration, start_date = EXCLUDED.start_date, end_date = EXCLUDED.end_date, price_eur = EXCLUDED.price_eur, price_dzd = EXCLUDED.price_dzd, difficulty = EXCLUDED.difficulty, highlights = EXCLUDED.highlights, itinerary = EXCLUDED.itinerary, gallery_urls = EXCLUDED.gallery_urls, cover_image = EXCLUDED.cover_image, facts = EXCLUDED.facts, notice = EXCLUDED.notice, included = EXCLUDED.included, packing = EXCLUDED.packing, faq = EXCLUDED.faq, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, display_order = EXCLUDED.display_order, is_published = EXCLUDED.is_published;

INSERT INTO dynamic_sections (section_key, title, nav_title, subtitle, content, layout_type, background_image, is_visible, display_order)
VALUES ('our-story',
  'Chaque voyage a son rythme',
  'Notre histoire',
  'Notre nom rend hommage à la tradition musicale gnaoua, qui résonne dans les nuits du désert.',
  '{"text":"Chez Gnaoua Tours, chaque voyage suit un rythme unique, celui des dunes qui ondulent sous le vent et des nuits qui scintillent sous les étoiles. Nous vous invitons à sentir la cadence des paysages, à vibrer au souffle des traditions et à vous perdre dans la magie des rencontres authentiques.\nNos sorties ne sont pas seulement des excursions : ce sont des expériences qui résonnent, des moments où le temps semble danser et où chaque pas raconte une histoire.","image":"/images/desert/group.webp"}'::jsonb,
  'centered',
  NULL,
  true,
  1)
ON CONFLICT (section_key) DO UPDATE SET title = EXCLUDED.title, nav_title = EXCLUDED.nav_title, subtitle = EXCLUDED.subtitle, content = EXCLUDED.content, layout_type = EXCLUDED.layout_type, background_image = EXCLUDED.background_image, is_visible = EXCLUDED.is_visible, display_order = EXCLUDED.display_order;

INSERT INTO dynamic_sections (section_key, title, nav_title, subtitle, content, layout_type, background_image, is_visible, display_order)
VALUES ('why-choose-us',
  'Pourquoi partir avec nous',
  'Pourquoi nous',
  NULL,
  '{"cards":[{"icon":"compass","title":"Guides touaregs","description":"Expérimentés et locaux, ils vous accompagnent sur tout le circuit."},{"icon":"heart","title":"Groupes limités","description":"De petits départs, pour le confort, la sécurité et la convivialité."},{"icon":"flame","title":"Cuisine fraîche sur feu","description":"Des repas variés préparés sur place par nos cuisiniers touaregs."},{"icon":"star","title":"Sites majeurs et spots cachés","description":"Les lieux célèbres, et ceux que seuls les guides connaissent."},{"icon":"shield","title":"Assistance sur place","description":"Une équipe locale qui encadre tout, dans des zones sécurisées."},{"icon":"music","title":"Soirées musicales","description":"Musique et ambiance autour du feu, sous les étoiles."}]}'::jsonb,
  'grid',
  NULL,
  true,
  2)
ON CONFLICT (section_key) DO UPDATE SET title = EXCLUDED.title, nav_title = EXCLUDED.nav_title, subtitle = EXCLUDED.subtitle, content = EXCLUDED.content, layout_type = EXCLUDED.layout_type, background_image = EXCLUDED.background_image, is_visible = EXCLUDED.is_visible, display_order = EXCLUDED.display_order;

INSERT INTO dynamic_sections (section_key, title, nav_title, subtitle, content, layout_type, background_image, is_visible, display_order)
VALUES ('bivouac',
  'Le soir, autour du feu',
  'Le bivouac',
  'Nuits sous tente, cuisine sur feu et musique',
  '{"text":"Le soir, on dort sous tente, au cœur du désert. Matelas et couvertures sont fournis.\nLe matin, un petit-déjeuner simple et complet : pain, miel ou confiture, café, lait, beurre et fromage à tartiner.\nNos cuisiniers touaregs préparent ensuite des repas variés et généreux, entre spécialités locales et cuisine saharienne. Et au souk de Djanet, ne manquez pas la Maynama, une douceur très appréciée des habitants.","image":"/images/desert/tea.webp"}'::jsonb,
  'text-right',
  NULL,
  true,
  6)
ON CONFLICT (section_key) DO UPDATE SET title = EXCLUDED.title, nav_title = EXCLUDED.nav_title, subtitle = EXCLUDED.subtitle, content = EXCLUDED.content, layout_type = EXCLUDED.layout_type, background_image = EXCLUDED.background_image, is_visible = EXCLUDED.is_visible, display_order = EXCLUDED.display_order;

INSERT INTO dynamic_sections (section_key, title, nav_title, subtitle, content, layout_type, background_image, is_visible, display_order)
VALUES ('djanet',
  'Djanet, la porte du désert',
  'Où c’est',
  'Vol depuis Alger, puis tout commence ici.',
  '{"text":"Au cœur du Tassili n’Ajjer, Djanet vous ouvre les portes d’un Sahara vivant : dunes sculptées par le vent, arches de grès, art rupestre millénaire, cuisine touarègue et bivouacs sous les étoiles.\nImmense et mystérieux, le Tassili n’Ajjer est un véritable musée à ciel ouvert. Classé au patrimoine mondial de l’UNESCO, il abrite un trésor d’art rupestre préhistorique, d’anciens sentiers caravaniers et des paysages sculptés par des millénaires de vent et de sable.","image":"/images/desert/acacia.webp"}'::jsonb,
  'map',
  NULL,
  true,
  3)
ON CONFLICT (section_key) DO UPDATE SET title = EXCLUDED.title, nav_title = EXCLUDED.nav_title, subtitle = EXCLUDED.subtitle, content = EXCLUDED.content, layout_type = EXCLUDED.layout_type, background_image = EXCLUDED.background_image, is_visible = EXCLUDED.is_visible, display_order = EXCLUDED.display_order;

INSERT INTO dynamic_sections (section_key, title, nav_title, subtitle, content, layout_type, background_image, is_visible, display_order)
VALUES ('the-desert',
  'Le désert, en images',
  'Galerie',
  NULL,
  '{"text":"","images":["/images/desert/camels.webp","/images/desert/guelta.webp","/images/desert/man.webp","/images/desert/walker.webp","/images/desert/fire.webp","/images/desert/petro.webp","/images/desert/palms.webp","/images/desert/towers.webp","/images/desert/caravan.webp","/images/desert/dawn.webp","/images/desert/swim.webp","/images/desert/art.webp"],"captions":["Caravane au coucher du soleil","Une guelta entre les falaises","Seul dans les dunes","La grande dune et son ombre","Le feu du soir","Gravure rupestre","Palmeraie au pied des falaises","Tours de grès rouge","Les dromadaires de l’expédition","Fin du jour sur le plateau","Baignade dans la guelta","Peintures rupestres"]}'::jsonb,
  'full-bleed',
  NULL,
  true,
  4)
ON CONFLICT (section_key) DO UPDATE SET title = EXCLUDED.title, nav_title = EXCLUDED.nav_title, subtitle = EXCLUDED.subtitle, content = EXCLUDED.content, layout_type = EXCLUDED.layout_type, background_image = EXCLUDED.background_image, is_visible = EXCLUDED.is_visible, display_order = EXCLUDED.display_order;

INSERT INTO dynamic_sections (section_key, title, nav_title, subtitle, content, layout_type, background_image, is_visible, display_order)
VALUES ('testimonials',
  'Ils en parlent encore',
  'Avis',
  NULL,
  '{"quotes":[{"name":"Marie Laurent","location":"Paris, France","text":"L’expérience de voyage la plus extraordinaire de ma vie. Le silence du désert, la gentillesse de nos guides, les nuits étoilées : inoubliable.","rating":5},{"name":"Thomas Müller","location":"Berlin, Allemagne","text":"Gnaoua Tours a dépassé toutes mes attentes. Le Tadrart Rouge donne l’impression d’être sur une autre planète. Professionnel, authentique et magique.","rating":5},{"name":"Sarah Chen","location":"Londres, Royaume-Uni","text":"J’ai beaucoup voyagé mais rien n’égale cela. Le désert a le pouvoir de réinitialiser l’âme. Merci, Gnaoua Tours, pour ce voyage incroyable.","rating":5}]}'::jsonb,
  'text-left',
  NULL,
  true,
  5)
ON CONFLICT (section_key) DO UPDATE SET title = EXCLUDED.title, nav_title = EXCLUDED.nav_title, subtitle = EXCLUDED.subtitle, content = EXCLUDED.content, layout_type = EXCLUDED.layout_type, background_image = EXCLUDED.background_image, is_visible = EXCLUDED.is_visible, display_order = EXCLUDED.display_order;

INSERT INTO dynamic_sections (section_key, title, nav_title, subtitle, content, layout_type, background_image, is_visible, display_order)
VALUES ('faq',
  'Avant de partir',
  'Questions',
  NULL,
  '{"items":[{"q":"Comment se passent les nuits ?","a":"Vous dormez en bivouac sous tente, au cœur du désert saharien. Il fait froid après le coucher du soleil : prévoyez des vêtements chauds."},{"q":"Dois-je apporter un sac de couchage ?","a":"Oui. Le matelas et les couvertures sont fournis, mais votre sac de couchage apporte plus de confort."},{"q":"Quelle est la taille des groupes ?","a":"Les départs se font en petits groupes afin de garantir confort, sécurité et convivialité."},{"q":"Comment sont organisés les repas ?","a":"Nos cuisiniers touaregs préparent chaque jour des repas variés et généreux, avec des spécialités locales."},{"q":"Qu’en est-il de la sécurité ?","a":"Le circuit est encadré par des guides touaregs expérimentés, exclusivement dans des zones sécurisées."},{"q":"Puis-je avoir du réseau et Internet ?","a":"La couverture est limitée dans la Tadrart et à Ihrir. Sefar est totalement hors réseau."},{"q":"Et pour les sanitaires ?","a":"En pleine nature, comme dans la plupart des expéditions. Merci de ne laisser aucune trace."},{"q":"Quels vêtements prévoir ?","a":"Des habits légers pour la journée et plus chauds pour le soir (pull ou polaire). N’oubliez pas casquette ou chapeau, crème solaire et lunettes de soleil."}]}'::jsonb,
  'faq',
  NULL,
  true,
  7)
ON CONFLICT (section_key) DO UPDATE SET title = EXCLUDED.title, nav_title = EXCLUDED.nav_title, subtitle = EXCLUDED.subtitle, content = EXCLUDED.content, layout_type = EXCLUDED.layout_type, background_image = EXCLUDED.background_image, is_visible = EXCLUDED.is_visible, display_order = EXCLUDED.display_order;

INSERT INTO site_settings (key, value)
VALUES ('site_name',
  '"Gnaoua Tours"'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
INSERT INTO site_settings (key, value)
VALUES ('site_logo',
  '"/images/desert/logol.png"'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
INSERT INTO site_settings (key, value)
VALUES ('contact_phone',
  '"+213 796 65 52 62"'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
INSERT INTO site_settings (key, value)
VALUES ('address',
  '"Alger et Djanet, Algérie"'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
INSERT INTO site_settings (key, value)
VALUES ('whatsapp_number',
  '"213796655262"'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
INSERT INTO site_settings (key, value)
VALUES ('instagram_url',
  '"https://www.instagram.com/gnaoua_tours"'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
INSERT INTO site_settings (key, value)
VALUES ('departure_city',
  '"Alger"'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Sample email left by the old seed: hide it unless it was changed
UPDATE site_settings SET value = '""'::jsonb WHERE key = 'contact_email' AND value = '"info@gnawatours.com"'::jsonb;

-- Photos visible in the admin media library
INSERT INTO media (file_name, file_url, file_type, file_size, alt_text, tags)
SELECT v.* FROM (VALUES
  ('acacia.webp', '/images/desert/acacia.webp', 'image/webp', 77078, 'Acacia devant les falaises', ARRAY['site']::text[]),
  ('art.webp', '/images/desert/art.webp', 'image/webp', 136038, 'Peintures rupestres', ARRAY['site']::text[]),
  ('camels.webp', '/images/desert/camels.webp', 'image/webp', 35678, 'Caravane au coucher du soleil', ARRAY['site']::text[]),
  ('caravan.webp', '/images/desert/caravan.webp', 'image/webp', 259324, 'Dromadaires de l’expédition', ARRAY['site']::text[]),
  ('cliff.webp', '/images/desert/cliff.webp', 'image/webp', 437730, 'Falaises du plateau', ARRAY['site']::text[]),
  ('dawn.webp', '/images/desert/dawn.webp', 'image/webp', 45264, 'Fin du jour sur le plateau', ARRAY['site']::text[]),
  ('dune.webp', '/images/desert/dune.webp', 'image/webp', 148372, 'Dunes et falaises rouges', ARRAY['site']::text[]),
  ('dunes.webp', '/images/desert/dunes.webp', 'image/webp', 50018, 'Dunes au soleil bas', ARRAY['site']::text[]),
  ('dusk.webp', '/images/desert/dusk.webp', 'image/webp', 81142, 'Crépuscule sur le plateau', ARRAY['site']::text[]),
  ('fire.webp', '/images/desert/fire.webp', 'image/webp', 95078, 'Le feu du soir', ARRAY['site']::text[]),
  ('group.webp', '/images/desert/group.webp', 'image/webp', 34846, 'Groupe assis sur une dune', ARRAY['site']::text[]),
  ('guelta.webp', '/images/desert/guelta.webp', 'image/webp', 194930, 'Une guelta entre les falaises', ARRAY['site']::text[]),
  ('guides.webp', '/images/desert/guides.webp', 'image/webp', 235610, 'L’équipe locale près du 4x4', ARRAY['site']::text[]),
  ('man.webp', '/images/desert/man.webp', 'image/webp', 66438, 'Seul dans les dunes', ARRAY['site']::text[]),
  ('palms.webp', '/images/desert/palms.webp', 'image/webp', 175112, 'Palmeraie au pied des falaises', ARRAY['site']::text[]),
  ('petro.webp', '/images/desert/petro.webp', 'image/webp', 162970, 'Gravure rupestre', ARRAY['site']::text[]),
  ('swim.webp', '/images/desert/swim.webp', 'image/webp', 203024, 'Baignade dans la guelta', ARRAY['site']::text[]),
  ('tea.webp', '/images/desert/tea.webp', 'image/webp', 62438, 'Théière sur le feu', ARRAY['site']::text[]),
  ('towers.webp', '/images/desert/towers.webp', 'image/webp', 65154, 'Tours de grès', ARRAY['site']::text[]),
  ('trek.webp', '/images/desert/trek.webp', 'image/webp', 186412, 'Marche sur le plateau', ARRAY['site']::text[]),
  ('walker.webp', '/images/desert/walker.webp', 'image/webp', 29520, 'La grande dune et son ombre', ARRAY['site']::text[]),
  ('logol.png', '/images/desert/logol.png', 'image/png', 56302, 'Logo Gnaoua Tours', ARRAY['site']::text[])
) AS v(file_name, file_url, file_type, file_size, alt_text, tags)
WHERE NOT EXISTS (SELECT 1 FROM media m WHERE m.file_url = v.file_url);

COMMIT;
