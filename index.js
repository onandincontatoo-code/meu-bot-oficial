import { 
  Client, 
  GatewayIntentBits, 
  Partials, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle,
  REST,
  Routes,
  SlashCommandBuilder
} from "discord.js";
import express from "express";

// Servidor Web para manter o Bot ativo 24/7 na hospedagem
const app = express();
const PORT = process.env.PORT || 8080;

app.get("/", (req, res) => {
  res.send("Bot Personalizado Online 24/7! 🚀");
});

app.listen(PORT, () => {
  console.log(`[HTTP] Servidor ouvindo na porta ${PORT}`);
});

// Configuração do Cliente Discord
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.GuildMember]
});

const BOT_TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;

// Comandos Slash
const commands = [
  new SlashCommandBuilder()
    .setName("regras")
    .setDescription("Exibe as regras do servidor"),

  new SlashCommandBuilder()
    .setName("sociais")
    .setDescription("Exibe os links das redes sociais"),

  new SlashCommandBuilder()
    .setName("live")
    .setDescription("Notifica que você está ao vivo!")
    .addStringOption(option => 
      option.setName("plataforma")
        .setDescription("Selecione a plataforma")
        .setRequired(true)
        .addChoices(
          { name: "Twitch", value: "twitch" },
          { name: "Kick", value: "kick" },
          { name: "YouTube", value: "youtube" }
        )
    )
    .addStringOption(option =>
      option.setName("titulo")
        .setDescription("Título da live")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("link")
        .setDescription("Link direto da live")
        .setRequired(true)
    )
].map(cmd => cmd.toJSON());

// Evento: Quando o bot estiver pronto
client.once("ready", async () => {
  console.log(`[BOT] Logado com sucesso como ${client.user.tag}!`);

  if (BOT_TOKEN && CLIENT_ID) {
    try {
      const rest = new REST({ version: "10" }).setToken(BOT_TOKEN);
      console.log("[BOT] Registrando comandos Slash...");
      await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
      console.log("[BOT] Comandos Slash registrados com sucesso!");
    } catch (error) {
      console.error("[BOT] Erro ao registrar comandos:", error);
    }
  }
});

// Evento: Boas-vindas quando novo membro entra
client.on("guildMemberAdd", async (member) => {
  try {
    const welcomeChannel = member.guild.channels.cache.find(
      c => c.name.includes("bem-vindo") || c.name.includes("boas-vindas")
    );

    if (welcomeChannel && welcomeChannel.isTextBased()) {
      const embed = new EmbedBuilder()
        .setTitle(`🥳 Bem-vindo(a) ao servidor, ${member.user.username}!`)
        .setDescription(`Ficamos muito felizes com a sua chegada! Por favor, dê uma olhada no canal de regras para garantir a melhor convivência possível.`)
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
        .setColor(0x00FF88)
        .setTimestamp();

      await welcomeChannel.send({ content: `Hey <@${member.id}>!`, embeds: [embed] });
    }
  } catch (err) {
    console.error("Erro ao enviar boas-vindas:", err);
  }
});

// Evento: Interação por Comandos Slash
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, options } = interaction;

  // Comando /regras
  if (commandName === "regras") {
    const embed = new EmbedBuilder()
      .setTitle("📜 REGRAS DO SERVIDOR")
      .setDescription(`
1️⃣ **Respeito Mútuo**: Trate todos os membros com educação e respeito.
2️⃣ **Sem SPAM/Divulgação**: Não divulgue links ou servidores sem autorização.
3️⃣ **Conteúdo Adequado**: Proibido conteúdo ofensivo, preconceituoso ou explícito.
4️⃣ **Uso dos Canais**: Utilize cada canal para o seu devido assunto.
5️⃣ **Siga as diretrizes do Discord**.
      `)
      .setColor(0xFF0055)
      .setFooter({ text: "Aproveite a comunidade!" });

    await interaction.reply({ embeds: [embed] });
  }

  // Comando /sociais
  if (commandName === "sociais") {
    const embed = new EmbedBuilder()
      .setTitle("🌐 MINHAS REDES SOCIAIS")
      .setDescription("Fique por dentro de todos os conteúdos e novidades nos links abaixo!")
      .setColor(0x00AAFF);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel("Twitch")
        .setStyle(ButtonStyle.Link)
        .setURL("https://twitch.tv"),
      new ButtonBuilder()
        .setLabel("Kick")
        .setStyle(ButtonStyle.Link)
        .setURL("https://kick.com"),
      new ButtonBuilder()
        .setLabel("YouTube")
        .setStyle(ButtonStyle.Link)
        .setURL("https://youtube.com")
    );

    await interaction.reply({ embeds: [embed], components: [row] });
  }

  // Comando /live
  if (commandName === "live") {
    const plataforma = options.getString("plataforma");
    const titulo = options.getString("titulo");
    const link = options.getString("link");

    let channelName = "twitch";
    let cor = 0x9146FF; // Roxo Twitch

    if (plataforma === "kick") {
      channelName = "kick";
      cor = 0x53FC18; // Verde Kick
    } else if (plataforma === "youtube") {
      channelName = "youtube";
      cor = 0xFF0000; // Vermelho YT
    }

    const targetChannel = interaction.guild.channels.cache.find(
      c => c.name.toLowerCase().includes(channelName)
    );

    const embed = new EmbedBuilder()
      .setTitle(`🔴 LIVE ON NA ${plataforma.toUpperCase()}!`)
      .setDescription(`**${titulo}**\n\nClique no botão abaixo para assistir agora!`)
      .setColor(cor)
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel(`Assistir na ${plataforma.toUpperCase()}`)
        .setStyle(ButtonStyle.Link)
        .setURL(link)
    );

    if (targetChannel && targetChannel.isTextBased()) {
      await targetChannel.send({ content: "@everyone Estamos ao vivo!", embeds: [embed], components: [row] });
      await interaction.reply({ content: `✅ Notificação enviada com sucesso no canal <#${targetChannel.id}>!`, ephemeral: true });
    } else {
      await interaction.reply({ embeds: [embed], components: [row] });
    }
  }
});

// Login do Bot
if (BOT_TOKEN) {
  client.login(BOT_TOKEN);
} else {
  console.log("Aguardando DISCORD_TOKEN para iniciar o Bot...");
}
