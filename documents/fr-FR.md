# Guide de l'utilisateur iScrcpy

iScrcpy est un outil de duplication d'écran Android basé sur [scrcpy](https://github.com/Genymobile/scrcpy), offrant une interface graphique simple et des options de personnalisation riches.

## Table des matières

- [Démarrage rapide](#démarrage-rapide)
- [Connexion des appareils](#connexion-des-appareils)
- [Paramètres d'affichage](#paramètres-daffichage)
- [Enregistrement](#enregistrement)
- [Paramètres de la fenêtre](#paramètres-de-la-fenêtre)
- [Mise en miroir de la caméra](#mise-en-miroir-de-la-caméra)
- [Paramètres d'encodage](#paramètres-dencodage)
- [Paramètres du serveur](#paramètres-du-serveur)
- [FAQ](#faq)
- [Raccourcis](#raccourcis)
- [Support](#support)
- [Licence](#licence)

---

## Démarrage rapide

### Configuration requise

- Windows 10/11
- Appareil Android 5.0+
- Débogage USB activé
- Connexion réseau WiFi

### Première utilisation

1. Téléchargez et installez iScrcpy
2. Connectez votre appareil Android à l'ordinateur
3. Autorisez le débogage USB sur votre appareil
4. Cliquez sur "Démarrer la Duplication" sur la carte de l'appareil

### Présentation de l'interface

**Barre de titre**

- Le logo en haut à gauche sert aussi de bouton pour afficher/masquer la barre latérale : survolez-le pour faire apparaître en fondu l'icône réduire/développer
- Changer de thème : alterne entre clair et sombre (sombre par défaut) ; la transition s'étend en cercle depuis le point de clic
- Sons de l'interface : activés/désactivés, désactivés par défaut
- Menu de langue : 简体中文, English, 日本語, 한국어, Español, Français, Türkçe
- Réduire / Agrandir / Fermer. À la fermeture, iScrcpy demande s'il faut "Réduire dans la barre" (rester en arrière-plan) ou "Quitter"

**Barre latérale**

- Pages : Appareils, Affichage, Encodage, Serveur, Journaux, À propos
- Une fois réduite, elle devient une barre d'icônes ; survolez une icône pour voir son nom dans une infobulle

Les notifications (duplication démarrée, enregistrement démarré, erreurs…) apparaissent en toasts en haut au centre de la fenêtre. Les indications des boutons utilisent des infobulles et les confirmations des boîtes de dialogue.

---

## Connexion des appareils

### Connexion USB

1. Connectez votre téléphone à l'ordinateur avec un câble USB
2. Appuyez sur "Autoriser" sur l'invite d'autorisation
3. L'appareil apparaîtra dans la liste des appareils USB
4. Cliquez sur "Démarrer la Duplication"

### Connexion WiFi

**Méthode 1: Utilisation du mode TCP/IP**

1. Connectez d'abord via USB
2. Cliquez sur "Activer WiFi" sur la carte de l'appareil
3. Attendez que l'adresse IP de l'appareil soit obtenue
4. Déconnectez le câble USB et utilisez la connexion WiFi

**Méthode 2: Connexion manuelle**

1. Assurez-vous que le téléphone et l'ordinateur sont sur le même réseau
2. Activez Options pour les développeurs → Débogage sans fil sur votre téléphone
3. Cliquez sur "Ajouter un Appareil WiFi"
4. Entrez l'adresse IP de l'appareil (ex: `192.168.1.100:5555`)

### Carte de l'appareil

Chaque carte affiche le nom de l'appareil, son id, un badge USB/WiFi et un badge d'état : En duplication, Connexion..., Connecté, Non autorisé, Hors ligne ou Démarrage... Un badge `REC` apparaît pendant un enregistrement de session.

| Contrôle | Quand il apparaît | Fonction |
|----------|-------------------|----------|
| Démarrer la Duplication / Arrêter la Duplication | Toujours | Lance ou arrête la duplication de cet appareil |
| Activer WiFi | Appareil USB connecté | Passe l'appareil en mode WiFi (TCP/IP) |
| Caméra | Toujours | Ouvre ou ferme une fenêtre de caméra indépendante pour cet appareil |
| Gestionnaire de fichiers | Connecté | Parcourez le stockage, téléversez / téléchargez / supprimez fichiers et dossiers |
| Installer APK | Connecté | Installe un APK depuis l'ordinateur |
| Enregistrer | En duplication | Démarre / arrête un enregistrement pour la session en cours (ne modifie pas le réglage "Enregistrement Automatique") |
| Couper le son / Rétablir le son | En duplication | Bascule l'audio pour la session en cours uniquement |
| Supprimer l'appareil | Hors duplication | Retire l'appareil de la liste |

L'en-tête de la page propose aussi Actualiser, Tout Connecter (lance la duplication sur tous les appareils connectés) et Ajouter un Appareil WiFi.

---

## Paramètres d'affichage

Ouvrez l'onglet "Affichage". La page est divisée en quatre segments sélectionnés en haut : **Vidéo et audio**, **Entrée et fenêtre**, **Enregistrement** et **Affichage et caméra**. Cliquez sur "Enregistrer les Paramètres" en haut à droite pour appliquer vos modifications. Sous les segments, l'**Aperçu de la commande** affiche la ligne de commande scrcpy qui sera lancée, avec un bouton Copier.

### Vidéo et audio

| Option | Description | Par défaut |
|--------|-------------|------------|
| Activer la Vidéo | Active/désactive le flux vidéo | Activé |
| Activer l'Audio | Active/désactive le flux audio | Activé |
| Source audio | Sortie (par défaut) : transfère tout l'audio et coupe la lecture sur l'appareil ; Lecture : capture l'audio des applis (Android 13+) et le laisse jouer ; Micro : capture le micro de l'appareil | Sortie |
| Continuer la lecture sur l'appareil | Source Lecture uniquement : joue l'audio sur l'appareil pendant le transfert | Désactivé |
| Résolution Maximale | Limite le côté le plus long : Résolution Originale, 480p, 720p, 1080p, 2K, 4K ou une valeur personnalisée | 1080p |
| Débit Vidéo | 1 / 2 / 4 / 8 / 16 / 32 Mbps ou une valeur personnalisée | 8 Mbps |
| Fréquence d'Images | 30 / 60 / 90 / 120 / 144 fps ou une valeur personnalisée | 60 fps |
| Buffer Vidéo | Millisecondes ; des valeurs élevées réduisent les saccades mais ajoutent de la latence (0 = désactivé) | 0 |

### Entrée et fenêtre

Section **Entrée** de ce segment :

| Option | Description | Par défaut |
|--------|-------------|------------|
| Mode clavier | SDK (par défaut), UHID (HID virtuel) ou AOA (USB uniquement). UHID et AOA simulent un clavier physique : configurez d'abord la disposition sur l'appareil. AOA n'est pas sélectionnable sous Windows | SDK |
| Mode souris | SDK (par défaut), UHID (HID virtuel) ou AOA (USB uniquement). UHID et AOA simulent une souris physique ; AOA ne fonctionne qu'en USB | SDK |
| Modificateur de raccourcis | Touche de modification des raccourcis scrcpy : Par défaut (Alt gauche + Super gauche), Ctrl gauche/droit, Alt gauche/droit, Super gauche/droit | Par défaut |

La section **Comportement de la Fenêtre** de ce segment est décrite dans [Paramètres de la fenêtre](#paramètres-de-la-fenêtre).

### Écran virtuel

Le segment **Affichage et caméra** contient les options d'écran virtuel :

| Option | Description | Par défaut |
|--------|-------------|------------|
| Écran virtuel | Crée un écran Android distinct au lieu de dupliquer l'écran principal. Nécessite le flux vidéo activé | Désactivé |
| Résolution et densité | Format `1920x1080` ou `1920x1080/420` ; vide utilise la taille et la densité de l'écran principal | Vide |
| Lancer l'appli (paquet) | Nom du paquet ouvert au lancement ; préfixez `?` pour rechercher par nom d'appli (ex. `?firefox`) | Vide |
| ID d'écran | Id de l'écran de l'appareil à dupliquer ; vide = écran principal (0). "Lire depuis l'appareil" liste les ids d'un appareil connecté | Vide |

---

## Enregistrement

### Enregistrement de base

1. Cliquez sur le bouton d'enregistrement de la carte de l'appareil pendant la duplication
2. Cliquez à nouveau pour arrêter l'enregistrement
3. Les vidéos sont enregistrées dans le dossier Téléchargements sauf si un Chemin d'Enregistrement est défini

Le bouton d'enregistrement n'affecte que la session en cours ; il ne modifie pas le réglage "Enregistrement Automatique".

### Paramètres d'enregistrement

Dans "Affichage" → "Enregistrement" :

| Option | Description | Par défaut |
|--------|-------------|------------|
| Enregistrement Automatique | Démarre l'enregistrement automatiquement à la connexion | Désactivé |
| Format d'enregistrement | MKV (robuste, par défaut) ou MP4 (compatibilité maximale). MKV reste lisible si scrcpy est arrêté brutalement ; MP4 peut rester sans index | MKV |
| Orientation d'enregistrement | Fait pivoter la vidéo dans le sens horaire : 0° / 90° / 180° / 270°. 0 conserve l'orientation de l'appareil | 0° |
| Sans fenêtre pendant l'enregistrement | Enregistre sans ouvrir de fenêtre. Appliqué uniquement pendant l'enregistrement ; ignoré pour la duplication normale | Désactivé |
| Enregistrer l'Audio | Enregistre l'audio avec la vidéo (garde le flux audio activé) | Désactivé |
| Chemin d'Enregistrement | Emplacement personnalisé ; cliquez sur Parcourir pour choisir un dossier. Vide = dossier Téléchargements | Vide |
| Limite de Temps d'Enregistrement | Durée maximale en secondes ; vide ou 0 = illimité | 0 |

### Formats d'enregistrement

- Conteneurs : MKV (par défaut) et MP4
- Le codec vidéo et le codec audio suivent les [Paramètres d'encodage](#paramètres-dencodage)
- Si le chemin d'enregistrement se termine par une autre extension de conteneur, le fichier est renommé pour correspondre au format choisi
- En cas d'interruption, les fichiers MKV restent lisibles ; pour MP4, iScrcpy tente de réparer un fichier tronqué à l'arrêt de l'enregistrement (enregistré en `*_fixed.mp4`)

---

## Paramètres de la fenêtre

Les options de fenêtre sont réparties sur deux segments de la page Affichage.

**Comportement de la Fenêtre** (Affichage → Entrée et fenêtre)

| Option | Description |
|--------|-------------|
| Toujours au Premier Plan | Garder la fenêtre de duplication au-dessus |
| Plein Écran | Démarrer en mode plein écran |
| Rester Éveillé | Garder l'écran de l'appareil allumé pendant la duplication |
| Éteindre l'écran au miroir | Éteint l'écran de l'appareil dès le démarrage de la duplication (la duplication continue) |
| Éteindre l'écran à la fermeture | Éteint l'écran de l'appareil quand scrcpy se termine |

**Paramètres de Fenêtre** (Affichage → Affichage et caméra)

| Option | Description |
|--------|-------------|
| Mode Sans Bordure | Masquer la barre de titre et les bordures de la fenêtre |
| Désactiver l'Économiseur d'Écran | Empêcher la veille et l'économiseur d'écran pendant la duplication |

---

## Mise en miroir de la caméra

### Démarrer la mise en miroir de la caméra

- Carte de l'appareil → bouton Caméra : ouvre (ou ferme) une fenêtre de caméra indépendante pour cet appareil, en utilisant les paramètres de caméra ci-dessous. La fenêtre de caméra suit la préférence audio
- Affichage → Affichage et caméra → Activer le Miroir de Caméra : duplique la caméra au lieu de l'écran quand vous cliquez sur "Démarrer la Duplication"

### Paramètres de caméra

Dans "Affichage" → "Affichage et caméra" :

| Option | Description | Par défaut |
|--------|-------------|------------|
| Appareil cible | Appareil connecté utilisé par "Lire depuis l'appareil" | Premier appareil connecté |
| Activer le Miroir de Caméra | Duplique la caméra au lieu de l'écran | Désactivé |
| ID caméra | Id de caméra rapporté par l'appareil ; vide laisse scrcpy choisir la première caméra. "Lire depuis l'appareil" liste les ids de l'appareil cible | Vide |
| Résolution de Caméra | 640x480 (VGA), 1280x720 (720p), 1920x1080 (1080p), 2560x1440 (2K), 3840x2160 (4K) | 1920x1080 |
| Caméra à utiliser | Auto (première caméra), Avant, Arrière ou Externe | Auto |
| Images de Caméra | 15 / 24 / 30 / 60 / 90 / 120 fps | 30 |

---

## Paramètres d'encodage

Allez dans l'onglet "Encodage" pour les options avancées :

### Codec vidéo

| Codec | Description |
|-------|-------------|
| H.264 (AVC) | Par défaut, meilleure compatibilité |
| H.265 (HEVC) | Compression plus élevée, nécessite la prise en charge de l'appareil |
| AV1 | Codec le plus récent, nécessite la prise en charge de l'appareil |
| VP8 / VP9 | Nécessitent la prise en charge de l'appareil |

### Encodeur vidéo

"Par Défaut (Système)" laisse scrcpy choisir l'encodeur. La liste des encodeurs est lue sur l'appareil connecté à l'ouverture du menu déroulant ; les encodeurs matériels sont signalés comme recommandés. Sans appareil connecté, la liste affiche "Aucun appareil connecté — Cliquez pour réessayer".

### Codec audio

| Codec | Description |
|-------|-------------|
| Opus | Par défaut, recommandé |
| AAC | Meilleure compatibilité |
| RAW | Audio non compressé |

### Ignorer les contraintes de l'encodeur vidéo

Passe les vérifications de capacité de l'encodeur. Utile si scrcpy affiche une résolution inférieure à celle demandée.

### Décodage matériel

Activé par défaut : la vidéo est décodée par le GPU de l'ordinateur, ce qui réduit l'usage du processeur. Désactivez-le dans l'onglet « Encodage » pour forcer le décodage logiciel si l'image est corrompue ou si le GPU n'est pas pris en charge.

### Mode de débit

Affiché comme non pris en charge : le scrcpy 5.x fourni n'a pas d'option CLI CBR/VBR. Le champ n'est conservé que pour la compatibilité des réglages et n'affecte pas le lancement.

---

## Paramètres du serveur

Ouvrez l'onglet "Serveur" :

### Scrcpy / ADB

Chemins des exécutables scrcpy et adb. Les binaires fournis sont utilisés par défaut ; cliquez sur Parcourir pour utiliser une version personnalisée. Les versions de scrcpy et adb sont affichées ci-dessous.

### Mode tunnel

- **Tunnel inverse (par défaut)**: Connexion via `adb reverse`
- **Tunnel direct**: Connexion via `adb forward`

### Nettoyage automatique

Lorsqu'il est activé, nettoie automatiquement les processus du serveur scrcpy lors de la déconnexion.

### Journal

- **Niveau de journal scrcpy** : Détaillé, Débogage, Info (par défaut), Avertissement ou Erreur. La sortie de scrcpy est visible dans la page journaux
- **Afficher les FPS** : écrit la fréquence d'images actuelle dans la sortie de scrcpy

### Mises à jour logicielles

- **Miroir de téléchargement** : Automatique (direct, puis miroir), Connexion directe uniquement ou Toujours via gh-proxy.com. Le mode automatique contacte d'abord GitHub directement puis bascule sur le miroir gh-proxy.com ; choisissez le miroir si GitHub est inaccessible depuis votre réseau (Chine continentale, par exemple)
- Pour rechercher des mises à jour, allez sur la page "À propos" et cliquez sur "Vérifier maintenant". La boîte de dialogue affiche les versions actuelle et la plus récente ainsi que les notes de version ; le bouton de téléchargement affiche la progression et un avis apparaît lorsque l'installeur a été récupéré via le miroir gh-proxy.com. Une fois le téléchargement terminé, cliquez sur "Installer maintenant" ou "Plus tard"

---

## FAQ

### Q: L'appareil ne répond pas?

1. Vérifiez si le câble USB prend en charge le transfert de données
2. Confirmez que le débogage USB est activé sur l'appareil
3. Essayez de reconnecter le câble USB
4. Vérifiez si les bons pilotes ADB sont installés

### Q: La duplication est saccadée?

1. Réduisez la résolution maximale
2. Diminuez le débit vidéo
3. Abaissez la limite de fréquence d'images
4. Essayez d'utiliser le réseau WiFi 5GHz

### Q: Pas de son?

1. Vérifiez que "Activer l'Audio" est activé dans "Affichage" → "Vidéo et audio"
2. Avec la source Lecture, activez "Continuer la lecture sur l'appareil" si vous voulez que le téléphone continue de jouer
3. Vérifiez le volume de l'ordinateur et que la carte de l'appareil n'est pas en sourdine
4. Certains appareils peuvent ne pas prendre en charge la transmission audio (la source Sortie requiert Android 11+)

### Q: Fichier d'enregistrement corrompu?

1. Utilisez le bouton d'enregistrement pour terminer normalement
2. Préférez MKV (par défaut) : il survit à un arrêt brutal
3. Évitez la déconnexion forcée pendant l'enregistrement
4. iScrcpy tentera automatiquement de réparer un fichier MP4 tronqué

### Q: Le clavier UHID / AOA ne saisit rien?

1. UHID et AOA simulent un clavier physique : configurez d'abord la disposition du clavier sur l'appareil
2. AOA ne fonctionne qu'en USB et n'est pas sélectionnable sous Windows
3. Sinon, utilisez le mode SDK par défaut

### Q: La recherche de mise à jour échoue?

Dans "Serveur" → "Mises à jour logicielles", réglez "Miroir de téléchargement" sur "Toujours via gh-proxy.com", puis recommencez "Vérifier maintenant" sur la page "À propos".

### Q: Comment quitter le plein écran?

Appuyez sur le raccourci `MOD+f`, ou redémarrez la duplication sans l'option plein écran.

---

## Raccourcis

`MOD` est la touche de modification des raccourcis : Alt gauche ou Super gauche par défaut, modifiable dans "Affichage" → "Entrée et fenêtre" → "Modificateur de raccourcis".

| Raccourci | Fonction |
|-----------|----------|
| `MOD+f` | Basculer en plein écran |
| `MOD+Gauche/Droite` | Faire pivoter l'écran à gauche / à droite |
| `MOD+g` | Redimensionner la fenêtre en 1:1 (pixel parfait) |
| `MOD+w` | Supprimer les bordures noires |
| `MOD+r` | Faire pivoter l'écran de l'appareil |
| `MOD+o` / `MOD+Shift+o` | Éteindre l'écran de l'appareil (duplication maintenue) / le rallumer |
| `MOD+h` / `MOD+b` / `MOD+p` | HOME / RETOUR / MARCHE |
| `MOD+Haut/Bas` | Monter / baisser le volume |
| `MOD+i` | Activer / désactiver le compteur de FPS |
| `Ctrl+Clic+Glisser` | Pincer pour zoomer / pivoter |
| Clic droit / clic du milieu | RETOUR (rallume l'écran s'il est éteint) / HOME |
| Déposer un APK sur la fenêtre | Installer l'APK |

---

## Support

- GitHub: [https://github.com/JochenYang/iScrcpy](https://github.com/JochenYang/iScrcpy)
- Rapport de problèmes: Veuillez soumettre via GitHub Issues

---

## Licence

Apache License 2.0
