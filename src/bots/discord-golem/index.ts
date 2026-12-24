// index.ts
// このファイルを実行する

// 必要なライブラリを読み込む
import {Client, Events, GatewayIntentBits, type Role, type TextChannel} from 'discord.js';
import * as toml from 'smol-toml';
import fs from 'fs';
import * as keywordVerifier from './modules/keywordVerifier.ts';
import type { Config } from './type.ts';

// クライアントを作成
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMessages,
    ]
});

// Configを読み込む関数
function loadConfig(): Config {
    const configContent = fs.readFileSync('./config/discord-golem.toml', 'utf8');
    return toml.parse(configContent) as Config;
}

let config: Config;
try {
    config = loadConfig();
} catch (error) {
    console.error('Configの読み込み中にエラーが発生しました:', error);
    throw error; // エラーが発生した場合は処理を中断
}

const settingsByGuild = new Map(
    Object.entries(config.servers).map(([guildId, settings]) => [guildId, {
        ...settings,
        keywordRegex: new RegExp(settings.keyword),
    }])
);

// Botのトークンを環境変数から取得
const token = process.env.DISCORD_GOLEM_TOKEN;

if (!token) {
    console.error('DISCORD_GOLEM_TOKENが設定されていません。');
    process.exit(1);
}

// メッセージが送信されたときの処理
client.on(Events.MessageCreate, async message => {
    if (message.author.bot) return; // Botのメッセージは無視
    if (!message.guild) return; // DMの場合は無視
    const settings = settingsByGuild.get(message.guild.id);
    if (!settings) return; // 未設定のサーバーは処理しない

    const role: Role | null = message.guild.roles.cache.get(settings.role_id) ?? null;
    const log_channel = message.guild.channels.cache.get(settings.log_channel_id);
    const textLogChannel = log_channel?.isTextBased() && 'send' in log_channel
        ? log_channel as TextChannel
        : null;

    // メッセージを処理(keywordVerifier.js)
    await keywordVerifier.validateKeyword(
        message,
        settings.keywordRegex,
        role,
        settings.introduction_channel_id,
        settings.dm_message_wrong,
        settings.dm_message_correct,
        textLogChannel
    );
});

// Botが起動したときの処理
client.once(Events.ClientReady, readyClient => {
    console.log(`${readyClient.user.tag}でログインしました。`);
    for (const [guildId, settings] of settingsByGuild) {
        if (guildId === 'example_server_id') continue; // Configの例示はスキップ
        if (!readyClient.guilds.cache.has(guildId)) {
            console.warn(`設定されたサーバーにBotが参加していません: ${guildId}`);
            continue;
        }
        const guild = readyClient.guilds.cache.get(guildId)!;
        if (!guild.roles.cache.has(settings.role_id)) {
            console.error(`ロールが見つかりません (server: ${guildId})`);
        }
        if (!guild.channels.cache.has(settings.log_channel_id)) {
            console.error(`ログチャンネルが見つかりません (server: ${guildId})`);
        }
    }
});

// Botを起動
client.login(token).catch(error => {
    console.error('ログイン中にエラーが発生しました:', error);
});
