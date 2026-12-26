# 📼 カセット・デスク (Cassette Desk)

Un bureau virtuel qui recrée l’ambiance du Japon des années 90, avec des widgets en forme de baladeur, de montre ou de bipeur. L’interface mêle japonais et français.

<img width="1511" height="752" alt="Capture d’écran 2026-12-26 à 16 18 19" src="https://github.com/user-attachments/assets/6eba4c38-a111-4d67-88fa-0fe390b8ca62" />

## Widgets

| Widget | Description |
| --- | --- |
| ウォークマン · Baladeur | Cinq morceaux façon city pop, synthétisés en direct, avec compteur et vumètres |
| 時計 · Montre | Heure, date et chronomètre sur afficheur 7 segments |
| ポケベル · Bipeur | Décodage des messages chiffrés des lycéens des années 90 (`0840`, `4649`…) |
| やること · À faire | Liste de tâches présentée comme une jaquette de compil |
| 天気 · Météo | Prévisions **fictives** pour Tokyo, Osaka, Sapporo et Naha |
| FMラジオ · Tuner FM | Stations imaginaires à chercher au milieu du souffle |
| 株価 · Bourse | Indice Nikkei 225 en direct, ou simulé si le flux est indisponible |
| メモ · Pense-bête | Bloc-notes libre |

## Fonctionnalités

- Widgets déplaçables à la souris, empilés sur les écrans de moins de 900 px de large
- Rack de cassettes pour ajouter ou retirer des widgets
- Menu **Affichage** : réorganiser, tout afficher, tout ranger et mode VHS
- Disposition, tâches et notes conservées dans le navigateur (`localStorage`)
- Barre de menus avec horloge japonaise et niveau de batterie (selon le navigateur)
- Bandeau défilant de fausses actualités d’époque

## Stack technique

Vue 3, TypeScript, Vite et Web Audio API. Les sons sont générés par le code, sans fichier audio.

## Installation

Prérequis : Node.js `^22.18.0` ou `>=24.12.0`.

```sh
git clone https://github.com/romainquencez/mockup.git
cd mockup
npm install
npm run dev
```

| Script | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Vérification des types et build de production |
| `npm run preview` | Prévisualisation du build |

## Le flux du Nikkei

Les données viennent de Yahoo Finance (point d’accès non officiel), qui n’envoie pas d’en-têtes CORS. Le widget passe donc par `/api/nikkei` :

- en local, par le proxy défini dans `vite.config.ts` ;
- en production, par la fonction Cloudflare Pages `functions/api/nikkei.ts`.

Chez un autre hébergeur, sans équivalent de cette route, le widget bascule sur des données simulées.

## Déploiement

Le projet est configuré pour Cloudflare Pages (`wrangler.toml`) :

```sh
npm run build
npx wrangler pages deploy
```

## Structure du projet

```text
functions/api/nikkei.ts   relais du Nikkei en production
src/
├── App.vue               bureau, menus, rack et bandeau d’actualités
├── audio.ts              musique, bips et souffle FM
└── components/
    ├── WidgetFrame.vue   cadre déplaçable
    ├── SevenSeg.vue      afficheur 7 segments
    └── widgets/          un fichier par widget
```

## Ajouter un widget

1. Créez le composant dans `src/components/widgets/`.
2. Importez-le dans `src/App.vue` et ajoutez une entrée au tableau `DEFS` (titres, modèle, couleur, largeur et position).
