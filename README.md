# Un prénom, un univers

![Un trou noir calculé en direct](icones/apercu.jpg)

Tape un prénom. Il devient un univers entier : un Big Bang, une galaxie, un trou noir, une planète, un pays et un ciel où les lettres se rallument. Le film dure trois minutes, avec une musique composée à partir des lettres. Ensuite, on pilote librement au-dessus de la planète.

Il n'y a ni vidéo, ni image, ni son enregistré. Tout est calculé en direct par la carte graphique. Le même prénom redonne toujours le même univers.

*English below.*

## S'en servir

Ouvre l'adresse du site (dans la colonne « About » de cette page) sur un téléphone, une tablette ou un ordinateur.

Pour l'installer comme une appli :

- **Android et ordinateur (Chrome, Brave, Edge)** : bouton « Installer l'appli » sur l'écran d'accueil.
- **iPhone et iPad (Safari)** : touche Partager, puis « Sur l'écran d'accueil ».

Une fois ouverte, l'appli marche aussi sans connexion.

| Action | Souris et clavier | Doigts |
| --- | --- | --- |
| Tourner autour | glisser | glisser |
| Zoomer | molette | deux doigts |
| Pause, son, chapitres | Espace, M, barre du bas | un toucher affiche la commande |
| Plein écran | F | automatique |
| Piloter le vol | souris ou flèches | un doigt |
| Changer l'heure du jour | molette, ou E et C | deux doigts |

## Vie privée

Pas de compte, pas de publicité, pas de suivi. Le prénom reste sur ton appareil. Dans un lien partagé, il est placé après le `#`, et le navigateur ne l'envoie pas au serveur.

## Modifier le projet

Il faut [Node.js](https://nodejs.org) 20 ou plus.

```
npm install
npm run voir     # le site sur http://127.0.0.1:8090
npm run essai    # parcours complet, avec Brave, Chrome ou Edge installé
```

Pas de framework ni de librairie 3D : du JavaScript et des shaders WebGL2. Les fichiers de `js/` sont mis bout à bout dans l'ordre de leur numéro.

| Fichier | Rôle |
| --- | --- |
| `00-moteur` | socle WebGL2, caméra, niveau de qualité |
| `05-langue` | textes français et anglais (pour ajouter une langue, copie un bloc) |
| `10-adn` | transforme un prénom en univers, par tirages reproductibles |
| `20-commun` | bruit, étoiles, atmosphère, relief creusé par 90 000 gouttes d'eau |
| `30-particules` | grains de lumière, Big Bang, galaxie |
| `40-trou` | trou noir : trajet de la lumière en espace courbe |
| `50-planete`, `60-pays` | planète, anneaux, montagnes, mer, nuages |
| `70-image`, `80-film` | halo, couleurs, horaires et caméras |
| `85-musique` | musique, en Web Audio |
| `90-appli` | écrans, commandes, vol libre, partage |

`site/` est généré : ne le modifie pas à la main. Chaque envoi sur `main` remet le site en ligne. Si tu copies le projet, choisis « GitHub Actions » dans Settings > Pages.

## Licence

Code et images : [MIT](LICENSE). Tu peux t'en servir, le modifier et le redistribuer. La police [Jost](https://github.com/indestructible-type/Jost) garde sa licence [SIL OFL](polices/OFL.txt).

Créé avec [Claude Code](https://claude.com/claude-code).

---

# One name, one universe

Type a first name and it becomes a whole universe: a Big Bang, a galaxy, a black hole, a planet, a land, and a night sky where the letters light up again. It is a three minute film with music composed from the letters. After that, you can fly freely over the planet.

There is no video, picture or recorded sound. Everything is computed live by the graphics card, and the same name always gives the same universe.

- **Install:** on Android and computers, use the "Install the app" button. On iPhone, tap Share, then "Add to Home Screen". It then works offline.
- **Privacy:** no account, no ads, no tracking. The name stays on your device.
- **Develop:** `npm install`, then `npm run voir`. Plain JavaScript and WebGL2 shaders, no framework.
- **License:** MIT. The Jost font keeps its SIL Open Font License.
