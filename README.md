# Notre village — carnet d'adresses en monde 3D

Un village 3D style Animal Crossing : une liste d'adresses par catégories (restaurants, cafés…), des habitants avec leurs phrases, des animaux qu'on dirige, une piscine, un lac de lave…

- `index.html` : la page (liste, monde 3D, habitants)
- `world.js` : le monde 3D (three.js)
- `lib/three.min.js` : three.js r128 (licence MIT)

## Publier sur GitHub Pages
Réglages du dépôt → Pages → Source : branche `main`, dossier `/ (root)`.

## Important
Cette page a été créée dans Claude, où elle utilisait une base de données partagée. Hors de Claude, elle fonctionne en « mode mémoire » : le monde 3D, les animaux et les animations marchent, mais les adresses et les habitants ajoutés ne sont ni enregistrés ni partagés entre visiteurs. Pour les garder, il faut brancher un vrai service de base de données (Supabase, Firebase…).
