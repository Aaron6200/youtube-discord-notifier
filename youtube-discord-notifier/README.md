# Bot Discord — notifications de nouvelles vidéos YouTube

Ce bot surveille les flux RSS publics des chaînes YouTube et publie une notification dans un salon Discord lorsqu'une nouvelle vidéo apparaît.

## Prérequis

- Node.js 18.17 ou plus récent
- Un serveur Discord où tu peux ajouter un bot
- L'identifiant du salon Discord à utiliser
- L'identifiant de chaque chaîne YouTube à surveiller

## 1. Créer le bot Discord

1. Ouvre https://discord.com/developers/applications
2. Clique sur **New Application**, puis donne un nom au bot.
3. Va dans **Bot** et clique sur **Reset Token** / **Copy** pour récupérer le token.
4. Va dans **OAuth2 > URL Generator**.
5. Coche le scope `bot`, puis la permission `Send Messages` et `Embed Links`.
6. Ouvre l'URL générée pour inviter le bot sur ton serveur.

Ne partage jamais le token du bot. Si tu l'as publié par erreur, régénère-le immédiatement.

## 2. Récupérer les identifiants

- Active le mode développeur dans Discord : Paramètres utilisateur > Avancés > Mode développeur.
- Clic droit sur le salon de notification > **Copier l'identifiant**.
- Pour une chaîne YouTube, ouvre sa page, puis récupère son identifiant de chaîne (souvent au format `UC...`). Ne mets pas le nom `@handle` à la place de l'ID.

## 3. Configurer le projet

1. Décompresse le dossier.
2. Ouvre un terminal dans ce dossier.
3. Installe les dépendances :

   ```bash
   npm install
   ```

4. Copie `.env.example` vers `.env`, puis colle le token Discord dans `DISCORD_TOKEN`.
5. Modifie `config.json` avec l'identifiant du salon et de la chaîne YouTube.

Exemple :

```json
{
  "discordChannelId": "123456789012345678",
  "youtubeChannels": [
    {
      "name": "Ma chaîne préférée",
      "channelId": "UCxxxxxxxxxxxxxxxxxxxxxx"
    }
  ]
}
```

Tu peux ajouter plusieurs objets dans `youtubeChannels`.

## 4. Démarrer le bot

```bash
npm start
```

Au premier démarrage, le bot mémorise la dernière vidéo de chaque chaîne sans publier de notification pour les anciennes vidéos. Ensuite, il vérifie les flux toutes les 5 minutes par défaut.

Pour changer la fréquence, modifie `POLL_MINUTES` dans `.env` (minimum : 1).

## Notes

- Le bot doit rester allumé pour vérifier les nouvelles publications : laisse-le tourner sur un ordinateur ou héberge-le sur un serveur.
- Les notifications dépendent de la disponibilité et de la mise à jour des flux RSS YouTube ; elles ne sont pas garanties à la seconde près.
- Les Shorts et les vidéos publiques peuvent apparaître dans le flux de la chaîne. Les directs et certains contenus peuvent se comporter différemment.
- Le fichier `data/state.json` conserve les dernières vidéos traitées. Ne le supprime pas si tu veux éviter de republier des notifications déjà envoyées.
