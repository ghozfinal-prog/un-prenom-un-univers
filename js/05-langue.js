// ─────────────────────────────────────────────────────────────
// Langues : français si l'appareil est en français, anglais sinon.
// Pour en ajouter une, copie un bloc et traduis-le.
// ─────────────────────────────────────────────────────────────
const TEXTES = {
  fr: {
    titre: 'Un prénom, un univers', intro: 'Mets le son. Ça dure trois minutes.', recu: (n) => `On t’a envoyé l’univers de ${n}. Mets le son.`, attente: 'Préparation de la lumière',
    champ: 'Tape un prénom', creer: 'Créer', autre: 'Autre prénom', revoir: 'Revoir', partager: 'Partager', copie: 'Lien copié', voler: (p) => `Voler librement sur ${p}`, retour: 'Revenir au ciel',
    installer: 'Installer l’appli', ios: 'Pour l’installer : touche Partager, puis « Sur l’écran d’accueil ».', code: 'Code source', langue: 'English',
    pause: 'Pause', reprendre: 'Reprendre', avancement: 'Avancement du film', couper: 'Couper le son', remettre: 'Remettre le son', plein: 'Plein écran', chapitres: ['Le prénom', 'Le début', 'La galaxie', 'Le trou noir', 'La planète', 'Le pays', 'Le ciel'],
    aide: 'La souris dirige le vol. Garde le clic appuyé pour accélérer. La molette change l’heure du jour.', aideDoigt: 'Glisse un doigt pour diriger le vol. Écarte deux doigts pour changer l’heure du jour.',
    note: 'Le même prénom redonne toujours le même univers. Une seule lettre change, et tout change.', impossible: 'Impossible d’afficher l’univers ici', besoin: 'Il faut un navigateur récent avec l’accélération graphique activée.', perdu: 'La carte graphique a redémarré. Recharge la page.',
    message: (n) => `J’ai créé l’univers de ${n}. Mets le son et regarde.`,
    fiche: { num: 'Univers n°', gal: 'Galaxie', bras: (n) => `${n} bras`, pla: 'Planète', ann: 'Anneaux', oui: 'oui', non: 'non', lune: 'Lune', lunes: 'Lunes', mus: 'Musique' },
    notes: ['do', 'do dièse', 'ré', 'mi bémol', 'mi', 'fa', 'fa dièse', 'sol', 'la bémol', 'la', 'si bémol', 'si'], modes: { mineur: 'mineur', dorien: 'dorien', majeur: 'majeur', lydien: 'lydien' },
    nombres: ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze'],
    flore: { vert: 'des forêts vertes', roux: 'des forêts rousses', violet: 'des plaines violettes', glace: 'des glaciers bleus', dore: 'des déserts dorés', jade: 'des mousses couleur jade', basalte: 'des herbes d’or sur roche noire', rose: 'des forêts roses' },
    film: (d) => [
      'Avant, il n’y avait rien.', `Juste ${d.lettres} lettre${d.n > 1 ? 's' : ''}.`, `${d.grains} grains de lumière.`, 'Attrape l’image et tourne autour. Ce n’est pas une vidéo.', 'La gravité les rassemble.',
      `Une galaxie à ${d.bras} bras. La tienne.`, 'En son centre, quelque chose avale la lumière.', 'Ici, chaque rayon de lumière est courbé pour de vrai.', 'Plus loin, un monde. Et des lumières dans la nuit.', `${d.planete}.`,
      `${d.anneaux ? 'Des anneaux, ' + d.lunes : maj(d.lunes)}, ${d.flore}.`, 'Personne n’a jamais vu ces montagnes.', 'Même moi, je les découvre avec toi.', 'Et puis la nuit tombe.', `${maj(d.lettres)} lettre${d.n > 1 ? 's' : ''}. Tout était dedans.`],
    lunes: ['', 'une lune', 'deux lunes', 'trois lunes'],
  },
  en: {
    titre: 'One name, one universe', intro: 'Turn the sound on. It lasts three minutes.', recu: (n) => `Someone sent you the universe of ${n}. Turn the sound on.`, attente: 'Preparing the light',
    champ: 'Type a first name', creer: 'Create', autre: 'Another name', revoir: 'Watch again', partager: 'Share', copie: 'Link copied', voler: (p) => `Fly freely over ${p}`, retour: 'Back to the sky',
    installer: 'Install the app', ios: 'To install it: tap Share, then “Add to Home Screen”.', code: 'Source code', langue: 'Français',
    pause: 'Pause', reprendre: 'Resume', avancement: 'Film progress', couper: 'Mute', remettre: 'Unmute', plein: 'Full screen', chapitres: ['The name', 'The beginning', 'The galaxy', 'The black hole', 'The planet', 'The land', 'The sky'],
    aide: 'Steer with the mouse. Hold the button to go faster. Scroll to change the time of day.', aideDoigt: 'Slide one finger to steer. Spread two fingers to change the time of day.',
    note: 'The same name always gives the same universe. Change one letter and everything changes.', impossible: 'The universe cannot be shown here', besoin: 'It needs a recent browser with graphics acceleration turned on.', perdu: 'The graphics card restarted. Reload the page.',
    message: (n) => `I created the universe of ${n}. Turn the sound on and watch.`,
    fiche: { num: 'Universe no.', gal: 'Galaxy', bras: (n) => `${n} arms`, pla: 'Planet', ann: 'Rings', oui: 'yes', non: 'no', lune: 'Moon', lunes: 'Moons', mus: 'Music' },
    notes: ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B'], modes: { mineur: 'minor', dorien: 'Dorian', majeur: 'major', lydien: 'Lydian' },
    nombres: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
    flore: { vert: 'green forests', roux: 'russet forests', violet: 'violet plains', glace: 'blue glaciers', dore: 'golden deserts', jade: 'jade green mosses', basalte: 'golden grass on black rock', rose: 'pink forests' },
    film: (d) => [
      'Before, there was nothing.', `Just ${d.lettres} letter${d.n > 1 ? 's' : ''}.`, `${d.grains} grains of light.`, 'Grab the picture and spin it. This is not a video.', 'Gravity pulls them together.',
      `A galaxy with ${d.bras} arms. Yours.`, 'At its heart, something swallows light.', 'Here, every ray of light is truly bent.', 'Further on, a world. And lights in the night.', `${d.planete}.`,
      `${d.anneaux ? 'Rings, ' + d.lunes : maj(d.lunes)}, ${d.flore}.`, 'No one has ever seen these mountains.', 'Even I am discovering them with you.', 'And then night falls.', `${maj(d.lettres)} letter${d.n > 1 ? 's' : ''}. It was all in there.`],
    lunes: ['', 'one moon', 'two moons', 'three moons'],
  },
};
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const memoire = { lire: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, ecrire: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let langue = memoire.lire('univers-langue') || (/^fr/i.test(navigator.language || 'fr') ? 'fr' : 'en');
if (!TEXTES[langue]) langue = 'en';
let L = TEXTES[langue];
const nombre = (x) => x.toLocaleString(langue === 'fr' ? 'fr-FR' : 'en-US');
