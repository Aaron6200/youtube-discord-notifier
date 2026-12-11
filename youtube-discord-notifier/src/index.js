require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const Parser = require("rss-parser");
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder
} = require("discord.js");

const config = require("../config.json");
const parser = new Parser();
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const STATE_PATH = path.join(__dirname, "..", "data", "state.json");
const pollMinutes = Math.max(1, Number(process.env.POLL_MINUTES || 5));
let state = {};

function loadState() {
  try {
    state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
  } catch {
    state = {};
  }
}

function saveState() {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
}

function getVideoId(item) {
  return item.id || item.guid || item.link;
}

function makeEmbed(item, channelName) {
  const videoUrl = item.link || `https://www.youtube.com/watch?v=${getVideoId(item)}`;
  const embed = new EmbedBuilder()
    .setColor(0xff0000)
    .setTitle(item.title || "Nouvelle vidéo YouTube")
    .setURL(videoUrl)
    .setDescription(`**${channelName}** vient de publier une nouvelle vidéo !`)
    .setTimestamp(item.pubDate ? new Date(item.pubDate) : new Date());

  const thumbnail = item.media?.$?.url
    || item["media:group"]?.["media:thumbnail"]?.[0]?.$?.url;

  if (thumbnail) embed.setThumbnail(thumbnail);
  return embed;
}

async function checkChannel(channel, discordTextChannel) {
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channel.channelId)}`;
  const feed = await parser.parseURL(feedUrl);
  const items = (feed.items || []).filter(item => getVideoId(item));

  if (!items.length) return;

  // Le flux RSS est généralement du plus récent au plus ancien.
  const newestFirst = items;
  const newestId = getVideoId(newestFirst[0]);
  const savedId = state[channel.channelId];

  // Au premier lancement, mémorise la dernière vidéo sans publier tout l'historique.
  if (!savedId) {
    state[channel.channelId] = newestId;
    saveState();
    console.log(`[INIT] ${channel.name}: dernière vidéo mémorisée.`);
    return;
  }

  const newItems = [];
  for (const item of newestFirst) {
    if (getVideoId(item) === savedId) break;
    newItems.push(item);
  }

  // Publier dans l'ordre chronologique si plusieurs vidéos sont sorties entre deux vérifications.
  for (const item of newItems.reverse()) {
    await discordTextChannel.send({
      content: "🎬 **Nouvelle vidéo YouTube !**",
      embeds: [makeEmbed(item, channel.name)]
    });
    console.log(`[OK] Nouvelle vidéo publiée: ${item.title}`);
  }

  if (newItems.length > 0) {
    state[channel.channelId] = newestId;
    saveState();
  }
}

async function pollAll() {
  const channel = await client.channels.fetch(config.discordChannelId).catch(() => null);
  if (!channel || !channel.isTextBased() || !channel.send) {
    console.error("Salon Discord introuvable ou non accessible. Vérifie discordChannelId.");
    return;
  }

  for (const ytChannel of config.youtubeChannels || []) {
    if (!ytChannel.channelId || ytChannel.channelId.startsWith("ID_")) {
      console.warn(`ID YouTube manquant pour ${ytChannel.name || "une chaîne"}.`);
      continue;
    }
    try {
      await checkChannel(ytChannel, channel);
    } catch (error) {
      console.error(`Erreur pour ${ytChannel.name}:`, error.message);
    }
  }
}

client.once("ready", async () => {
  console.log(`Connecté en tant que ${client.user.tag}`);
  loadState();
  await pollAll();
  setInterval(pollAll, pollMinutes * 60 * 1000);
  console.log(`Vérification des chaînes toutes les ${pollMinutes} minutes.`);
});

if (!process.env.DISCORD_TOKEN) {
  console.error("DISCORD_TOKEN manquant. Copie .env.example vers .env et ajoute le token.");
  process.exit(1);
}

client.login(process.env.DISCORD_TOKEN);
