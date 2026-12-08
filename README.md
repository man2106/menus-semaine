# Menus de la semaine

Les menus du soir de la famille : propositions rapides et petit budget, liste des courses par magasin,
promos des magasins proches, qui cuisine, présences et validation par chacun.

Site : https://man2106.github.io/menus-semaine/

- `index.html` : l'application
- `js/demarrage.js` : charge `donnees/recettes-base.json`, puis les scripts de l'application dans l'ordre (liste dans `data-scripts` de `index.html`) :
  `donnees.js`, `menus.js`, `courses.js`, `promos.js`, `vues.js`, `accueil.js` (onglet Menu : semaine en cours et proposition de la semaine suivante), `fenetres.js`, `pdf.js`, `famille.js`, `app.js` (scripts classiques, variables globales partagées)
- Onglets : Menu (cette semaine + semaine prochaine), Courses, Recettes (liste, recherche et seul endroit où l'on crée une recette), Famille, Plus
- `js/partage.js` : connexion à la base partagée (Supabase) avec le code d'invitation de la famille
- `supabase/schema.sql` : structure de la base et règles d'accès (sans les codes)
- `supabase/votes-verrouilles.sql` : à exécuter à la main dans Supabase (SQL Editor) : rubriques `avis` et `envies`, un vote par personne et par plat, et verrou (un vote enregistré ne se modifie plus, sauf par le propriétaire)
- Repas annulés : un repas peut être annulé (jour passé, ce soir ou à venir, même dans une semaine validée) avec une raison facultative ; la fiche de la semaine (`semaines/<lundi>`) garde `annules` = `{"<jour 0-6>": {raison, texte, par, quand}}` et le plat reste pour pouvoir rétablir. Aucun script SQL n'est nécessaire.
