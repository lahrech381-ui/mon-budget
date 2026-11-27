# Mon Budget — Le Budget Idéal du Salarié

Application web **bilingue français / arabe** de gestion de budget salarial.
Elle répartit le salaire net en cinq enveloppes configurables, suit les dépenses
réelles, alerte sur les dépassements et produit des rapports professionnels.

- Français : **Le Budget Idéal du Salarié** — *Organisez votre salaire, maîtrisez vos dépenses et atteignez vos objectifs financiers.*
- Arabe : **الميزانية المثالية للموظف** — *نظّم راتبك، تحكّم في مصاريفك، وحقق أهدافك المالية.*

L'application est **local-first** : aucun compte n'est nécessaire et les données
restent dans le `localStorage` du navigateur. Un schéma Supabase/PostgreSQL est
fourni pour une synchronisation future optionnelle.

---

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Règles métier](#règles-métier)
3. [Stack technique](#stack-technique)
4. [Installation et lancement](#installation-et-lancement)
5. [Scripts disponibles](#scripts-disponibles)
6. [Structure du projet](#structure-du-projet)
7. [Données et sauvegarde](#données-et-sauvegarde)
8. [Synchronisation Supabase (optionnelle)](#synchronisation-supabase-optionnelle)
9. [Déploiement](#déploiement)
10. [Tests et scénarios](#tests-et-scénarios)
11. [Accessibilité, RTL et formats](#accessibilité-rtl-et-formats)
12. [Limites connues](#limites-connues)

---

## Fonctionnalités

### Configuration du budget

- Salaire net mensuel, devise (MAD par défaut, EUR, USD, GBP, SAR, AED, TND, DZD, CAD, CHF ou code personnalisé), autres revenus mensuels.
- Assistant de configuration en 5 étapes : revenus, logement, transport, taux, objectifs.
- Cinq enveloppes : **Logement 50 %**, **Transport 15 %**, **Loisirs 10 %**, **Épargne 20 %**, **Donation 5 %**.
- Pourcentages entièrement modifiables. Le total doit être exactement égal à 100 % : l'enregistrement est bloqué sinon.
- Réinitialisation aux taux par défaut, sans jamais modifier automatiquement des taux personnalisés.
- Répartition de l'épargne entre urgence et long terme (total 100 %).
- Donation calculée automatiquement selon le taux ou fixée manuellement.
- Profils multiples : création, modification, duplication, renommage, activation, suppression (le dernier profil est protégé).

### Logement et transport

- **Locataire** : loyer uniquement ; le crédit immobilier est masqué.
- **Propriétaire** : sans crédit ou avec crédit mensuel ; le loyer est masqué.
- **Motorisé** : carburant, assurance automobile et entretien disponibles.
- **Non motorisé** : toutes les dépenses automobiles sont masquées.
- **Transport en commun** : disponible pour tous les profils.
- Ajout rapide des charges fixes configurées au mois sélectionné, sans doublon.

### Dépenses

- Création, modification et suppression avec date, catégorie, sous-catégorie, description, montant et mode de paiement.
- Recherche plein texte, filtres par catégorie et par mode de paiement, navigation mensuelle.
- Les dépenses incompatibles avec le profil sont signalées comme masquées et **exclues de tous les calculs**.
- Total du mois, total filtré et compteur de résultats.

### Tableau de bord et analyse

- Salaire, total des revenus, total des dépenses, épargne, solde restant, taux de consommation.
- Graphique circulaire de répartition du salaire.
- Graphique budget prévu vs dépenses réelles.
- Barres de progression par catégorie avec statuts : respecté, presque épuisé (≥ 80 %), dépassé.
- Alertes de dépassement, assistant budgétaire automatique, projection d'épargne annuelle.
- Charges fixes, dépenses récentes et actions rapides.
- Comparaison théorique / réel et comparaison entre mois.

### Rapports et exports

- Rapport mensuel détaillé par catégorie et sous-catégorie.
- Comparaison des mois et historique annuel.
- **Excel** : résumé, catégories, dépenses, historique et comparaison.
- **PDF français (LTR)** et **PDF arabe (RTL)** avec mise en page professionnelle.
- Impression via une fenêtre de rapport dédiée.
- Les exports utilisent la langue et le mois sélectionnés.

### Simulateur

- Simulation d'augmentation ou de baisse de salaire (montant exact ou ±5 %, ±10 %).
- Simulation de nouveaux pourcentages.
- Comparaison situation actuelle / simulée, impact sur l'épargne annuelle et le solde.
- Application explicite après confirmation ; aucune donnée n'est modifiée pendant l'aperçu.

### Cycle mensuel

- Clôture d'un mois avec archivage du résumé (revenus, dépenses, épargne, solde, totaux par catégorie).
- Passage au mois suivant sans supprimer les dépenses : l'historique reste intact.
- Liste des mois clôturés dans les paramètres.

### Bilingue et design

- Interface française LTR et interface arabe RTL complète (`dir="rtl"`).
- Traduction des menus, formulaires, tableaux, messages, graphiques et rapports.
- Police **Manrope** en français, **Cairo** en arabe.
- Chiffres latins (`ar-MA-u-nu-latn`) pour une lecture fiable des montants.
- Design FinTech navy / vert / blanc, cartes arrondies, responsive mobile, tablette et desktop.

---

## Règles métier

| Règle | Comportement |
| --- | --- |
| Locataire | Loyer visible, crédit immobilier masqué |
| Propriétaire sans crédit | Ni loyer ni crédit |
| Propriétaire avec crédit | Crédit visible, loyer masqué |
| Motorisé | Carburant, assurance, entretien visibles |
| Non motorisé | Dépenses automobiles masquées |
| Transport en commun | Visible pour tous les profils |
| Total des taux | Doit valoir exactement 100 % pour enregistrer |
| Taux personnalisés | Jamais modifiés automatiquement |
| Dépenses masquées | Exclues du budget, du tableau de bord, des rapports et des exports |
| Recalcul | Instantané à chaque ajout, modification ou suppression |
| Clôture mensuelle | Archive un résumé, conserve les dépenses et l'historique |
| Suppression de profil | Impossible s'il ne reste qu'un profil |

---

## Stack technique

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS 3.4** (palette et composants maison de style shadcn)
- **Recharts** pour les graphiques
- **xlsx** pour Excel, **jsPDF** + **html2canvas** pour les PDF
- **lucide-react** pour les icônes
- **Vitest** pour les tests
- **Supabase / PostgreSQL** : schéma SQL optionnel fourni

---

## Installation et lancement

### Prérequis

- **Node.js 20 ou supérieur**
- **npm 10 ou supérieur**

### Installation

```bash
npm install
```

### Développement

```bash
npm run dev
```

Ouvrir <http://localhost:5173>.

### Vérification TypeScript

```bash
npm run typecheck
```

### Build de production

```bash
npm run build
```

Le dossier `dist/` contient l'application statique prête à être déployée.

### Prévisualisation du build

```bash
npm run preview
```

Ouvrir <http://localhost:4173>.

### Première utilisation

1. La page d'accueil bilingue s'affiche.
2. Cliquer sur **Commencer gratuitement** (ou **Voir la démonstration** pour charger deux profils d'exemple).
3. Renseigner le salaire, la devise, le logement et le transport.
4. Vérifier que le total des taux vaut 100 %, puis créer le profil.
5. Ajouter les dépenses depuis **Nouvelle dépense** ou la page **Dépenses**.

---

## Scripts disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Serveur de développement Vite |
| `npm run build` | Vérification TypeScript + build de production |
| `npm run preview` | Prévisualisation du build |
| `npm run typecheck` | Vérification TypeScript seule |
| `npm test` | Exécution des tests Vitest |
| `npm run test:watch` | Tests en mode watch |

---

## Structure du projet

```text
.
├─ src/
│  ├─ components/
│  │  ├─ layout/          # Sidebar, Topbar, AppShell
│  │  ├─ ui/              # Button, Card, Dialog, Input, Select, Slider…
│  │  ├─ CategoryIcon.tsx
│  │  ├─ ExpenseDialog.tsx
│  │  ├─ PageHeader.tsx
│  │  ├─ StatCard.tsx
│  │  └─ Toaster.tsx
│  ├─ context/
│  │  └─ AppContext.tsx   # État global, profils, dépenses, clôture, sauvegardes
│  ├─ lib/
│  │  ├─ calculations.ts  # Moteur de calcul, statuts, insights, simulations
│  │  ├─ constants.ts     # Catégories, sous-catégories, devises, couleurs
│  │  ├─ demo.ts          # Données de démonstration
│  │  ├─ export.ts        # Excel, PDF, impression, rapport HTML
│  │  ├─ i18n.ts          # Traductions FR / AR
│  │  ├─ profile.ts       # Fabriques, visibilité, charges fixes
│  │  ├─ storage.ts       # Persistance locale et normalisation des imports
│  │  └─ utils.ts         # Formats, dates, helpers
│  ├─ pages/              # Landing, Setup, Dashboard, Expenses, Budget,
│  │                      # Reports, Simulator, Profiles, Settings
│  ├─ App.tsx
│  ├─ main.tsx
│  ├─ index.css
│  └─ types.ts
├─ supabase/
│  ├─ schema.sql          # Tables, contraintes, index, RLS, triggers, vue
│  └─ seed.sql            # Jeu de démonstration pour Supabase
├─ index.html
├─ package.json
├─ tailwind.config.js
├─ tsconfig.json
├─ vite.config.ts
├─ vitest.config.ts
└─ .env.example
```

---

## Données et sauvegarde

- Clé de stockage : `mon-budget.state.v1`.
- Format versionné (`version: 1`) et normalisé à chaque chargement : les données
  corrompues ou incomplètes ne bloquent pas l'application.
- **Paramètres → Exporter une sauvegarde JSON** télécharge tous les profils,
  dépenses, archives et préférences.
- **Paramètres → Importer une sauvegarde** restaure un fichier exporté.
- **Paramètres → Charger les données de démonstration** remplace l'état courant
  par deux profils d'exemple.
- **Paramètres → Supprimer toutes les données** réinitialise l'application.
- Aucun appel réseau n'est effectué par l'application en mode local.

> Conseil : téléchargez une sauvegarde avant de vider le cache du navigateur ou
> de changer d'appareil.

---

## Synchronisation Supabase (optionnelle)

L'application est livrée **fonctionnelle sans backend**. Le schéma suivant est
prêt pour une synchronisation future :

1. Créer un projet sur [supabase.com](https://supabase.com).
2. Ouvrir **SQL Editor** et exécuter `supabase/schema.sql`.
3. Facultativement, exécuter `supabase/seed.sql` pour créer un profil de démonstration
   rattaché au premier utilisateur existant.
4. Copier `.env.example` vers `.env.local` et renseigner :

```env
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre_cle_anon_publique
```

5. Ne jamais exposer la clé `service_role` côté client.

Le schéma comprend :

- `budget_profiles` : paramètres financiers, pourcentages, répartition de l'épargne, donation ;
- `expenses` : dépenses avec contrainte catégorie / sous-catégorie ;
- `monthly_archives` : résumés de clôture, un par profil et par mois ;
- `user_preferences` : langue, profil actif, mois sélectionné ;
- index, triggers `updated_at`, contraintes de validation ;
- **Row Level Security** : chaque utilisateur ne lit et ne modifie que ses données ;
- vue `monthly_category_totals` pour les agrégats.

> La couche de synchronisation côté client n'est pas activée dans cette version :
> le stockage local reste la source de vérité. Le schéma sert de base à une
> intégration ultérieure (authentification, file de synchronisation, résolution
> de conflits).

---

## Déploiement

L'application est un SPA statique : aucun serveur Node n'est requis en production.

### Vercel

1. Importer le dépôt dans Vercel.
2. Framework preset : **Vite**.
3. Build command : `npm run build`.
4. Output directory : `dist`.
5. Déployer.

### Netlify

1. Créer un site depuis le dépôt.
2. Build command : `npm run build`.
3. Publish directory : `dist`.
4. Déployer.

### Hébergement statique classique

```bash
npm run build
```

Copier le contenu de `dist/` sur n'importe quel hébergement statique
(serveur web, S3 + CDN, GitHub Pages, etc.). Comme l'application n'utilise pas
de routes serveur, aucune règle de réécriture n'est indispensable ; pour un
hébergement avec routage par chemin, rediriger les 404 vers `index.html`.

### Variables d'environnement

Aucune variable n'est requise pour le mode local. Les variables Supabase sont
optionnelles et ne doivent contenir que la clé **anon** publique.

---

## Tests et scénarios

### Tests automatisés

```bash
npm test
```

La suite `src/lib/calculations.test.ts` couvre **16 tests** :

- visibilité locataire / propriétaire, avec ou sans crédit ;
- visibilité motorisé / non motorisé et transport public ;
- charges fixes selon le profil ;
- calcul des enveloppes par défaut et personnalisées ;
- validation stricte du total à 100 % ;
- validation de la répartition de l'épargne ;
- exclusion des dépenses masquées ;
- détection des dépassements et des enveloppes presque épuisées ;
- calcul de l'épargne, du don, du solde et des taux ;
- donation automatique ou manuelle ;
- simulation sans modification des données réelles ;
- historique mensuel et totaux annuels.

### Scénarios manuels recommandés

1. **Locataire motorisé** : créer un profil avec loyer, carburant, assurance et
   entretien. Vérifier que le crédit est absent et que le transport public est proposé.
2. **Locataire non motorisé** : vérifier que carburant, assurance et entretien
   disparaissent des formulaires, filtres et rapports.
3. **Propriétaire avec crédit et voiture** : vérifier que le loyer est masqué et
   que le crédit ainsi que les dépenses automobiles sont disponibles.
4. **Propriétaire sans crédit ni voiture** : vérifier qu'aucune dépense de
   logement contractuelle ni automobile n'est proposée, hors charges courantes.
5. **Modification des taux** : passer Logement à 45 % et Transport à 20 %,
   enregistrer, vérifier les montants recalculés et la persistance après rechargement.
6. **Total invalide** : saisir un total de 95 % ; le bouton d'enregistrement doit
   être bloqué avec un message explicite.
7. **Dépassement** : ajouter une dépense Loisirs supérieure à 10 % du salaire ;
   vérifier l'alerte, la barre rouge et l'assistant.
8. **Dépense masquée** : ajouter du carburant à un profil non motorisé, activer
   « Afficher les dépenses masquées », vérifier qu'elle n'entre dans aucun total.
9. **Bascule FR / AR** : vérifier le sens RTL, la police Cairo, les menus, les
   tableaux, les graphiques et les exports PDF arabes.
10. **Clôture mensuelle** : clôturer le mois, vérifier l'archive, le passage au
    mois suivant et la conservation des dépenses dans l'historique.
11. **Exports** : télécharger Excel, PDF français, PDF arabe et tester l'impression.
12. **Sauvegarde** : exporter le JSON, vider les données, réimporter et vérifier
    la restauration complète.

---

## Accessibilité, RTL et formats

- Utilisation de propriétés logiques Tailwind (`ms-*`, `me-*`, `start-*`, `end-*`)
  pour un miroir RTL automatique.
- `document.documentElement.dir` et `lang` mis à jour à chaque changement de langue.
- Libellés ARIA sur les sélecteurs de mois, de profil, de langue et les actions
  principales.
- Navigation clavier dans les dialogues (fermeture par `Échap`), focus visible.
- Montants formatés avec `Intl.NumberFormat` et chiffres latins en arabe.
- Dates et mois localisés (`fr-FR`, `ar-MA`).
- Contrastes navy / blanc et vert / navy adaptés aux surfaces claires et sombres.

---

## Limites connues

- Les données sont propres à un navigateur et à un appareil. Utilisez l'export
  JSON pour les transférer.
- La synchronisation Supabase n'est pas encore branchée à l'interface ; seul le
  schéma de données est fourni.
- Les PDF sont générés par capture HTML : ils sont fidèles au rendu écran, mais
  peuvent être plus lourds qu'un PDF vectoriel.
- Les taux de change ne sont pas appliqués : la devise est un choix d'affichage,
  pas une conversion.
- L'application ne remplace pas un conseiller financier.

---

## Licence

Projet privé — tous droits réservés.
