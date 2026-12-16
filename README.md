# Bissap Express Parakou — SaaS de vente de jus 🍹

Site de vente en ligne (version 1, 100 % HTML/CSS/JS, sans backend) pour la vente et la livraison de jus naturels à Parakou, Bénin : **bissap, yaourt, ananas, baobab et café**.

## Fonctionnalités

- **Vitrine** : catalogue des 5 jus en 500 ml et 1 L, prix en FCFA, zones de livraison de Parakou.
- **Panier** : ajout/retrait de bouteilles, calcul du sous-total, frais de livraison par quartier, livraison offerte dès 5 000 FCFA.
- **Commande WhatsApp** : le client remplit le formulaire (nom, téléphone, quartier, heure, mode de paiement à la livraison — espèces / MTN MoMo / Moov Money) et la commande s'ouvre préremplie dans WhatsApp.
- **Espace vendeur** (`admin.html`) : statistiques du jour, liste des commandes, changement de statut (nouvelle / confirmée / livrée / annulée), export CSV. Code vendeur par défaut : `1234`.
- **Responsive** : fonctionne sur téléphone (la majorité des clients) comme sur ordinateur.

## Configuration

Tout se règle dans `config.js` :

| Champ | Description |
|---|---|
| `whatsappNumber` | Votre numéro WhatsApp au format international sans `+` (ex. `2290197000000`). **À changer absolument.** |
| `zoneDeliveryFee` | Frais de livraison par quartier de Parakou. |
| `deliveryFee` | Frais par défaut si un quartier manque. |
| `freeDeliveryFrom` | Montant d'achat à partir duquel la livraison est offerte. |
| `products` | Prix, descriptions et produits du catalogue. |

Le code vendeur se change dans la constante `PIN` en haut de `admin.html`.

## Mise en ligne

Le site est entièrement statique : déposez les 4 fichiers sur n'importe quel hébergeur statique gratuit (GitHub Pages, Netlify, Vercel, Cloudflare Pages) et il fonctionne immédiatement.

Avec GitHub Pages : `Settings → Pages → Branch: main → Save`, le site sera disponible à `https://<votre-compte>.github.io/<nom-du-repo>/`.

## Limites connues (version 1)

- Les commandes enregistrées dans l'espace vendeur sont stockées dans le navigateur du client : la source de vérité reste le message WhatsApp reçu. Une version 2 avec base de données peut centraliser tout cela.
- Le code vendeur côté client est un verrou simple, pas une sécurité forte : ne stockez rien de sensible dans l'espace vendeur.
