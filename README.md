# Notre village — carnet d'adresses en monde 3D

Un village 3D style Animal Crossing : une liste d'adresses par catégories (restaurants, cafés…), des habitants avec leurs phrases, des animaux qu'on dirige, une piscine, un lac de lave…

- `index.html` : la page (liste, monde 3D, habitants)
- `world.js` : le monde 3D (three.js)
- `lib/three.min.js` : three.js r128 (licence MIT)

## Publier sur GitHub Pages
Réglages du dépôt → Pages → Source : branche `main`, dossier `/ (root)`.

## Base de données (Firebase / Firestore)
La page utilise Firestore (projet `adresses-partagees`) : adresses et habitants sont partagés en direct entre tous les visiteurs. Si Firebase est injoignable, elle bascule en « mode mémoire » (données gardées dans le navigateur seulement).

Règles de sécurité à coller dans Firestore → Règles :

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /adresses/{id} { allow read, write: if true; }
    match /persos/{id}   { allow read, write: if true; }
    match /meta/{id}     { allow read, create: if true; }
  }
}
```
