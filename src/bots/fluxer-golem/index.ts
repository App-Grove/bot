// index.ts
// このファイルを実行する

// 必要なライブラリを読み込む
import { Client, Events, type Role, type TextBasedChannel } from '@fluxerjs/core';
import * as toml from 'smol-toml';
import fs from 'fs';
import * as keywordVerifier from './modules/keywordVerifier.ts';
import type { Config } from './type.ts';

// クライアントを作成（FluxerではGateway Intentsは不要）
const client = new Client();

// Configを読み込む関数
function loadConfig(): Config {
    const configContent = fs.readFileSync('./config/fluxer-golem.toml', 'utf8');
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
const token = process.env.FLUXER_GOLEM_TOKEN;

if (!token) {
    console.error('FLUXER_GOLEM_TOKENが設定されていません。');
    process.exit(1);
}

// メッセージが送信されたときの処理
client.on(Events.MessageCreate, async message => {
    if (message.author.bot) return; // Botのメッセージは無視
    if (!message.guildId) return; // DMの場合は無視
    const settings = settingsByGuild.get(message.guildId);
    if (!settings) return; // 未設定のサーバーは処理しない

    const guild = message.guild ?? await message.resolveGuild().catch(() => null);
    if (!guild) return;

    const role: Role | null = guild.roles.get(settings.role_id)
        ?? await guild.fetchRole(settings.role_id).catch(() => null);
    const logChannel = guild.channels.get(settings.log_channel_id)
        ?? await client.channels.fetch(settings.log_channel_id).catch(() => null);
    const textLogChannel: TextBasedChannel | null = logChannel?.isTextBased()
        ? logChannel
        : null;

    // メッセージを処理(keywordVerifier.ts)
    await keywordVerifier.validateKeyword(
        message,
        settings.keywordRegex,
        role,
        settings.introduction_channel_id,
        settings.dm_message_wrong,
        settings.dm_message_correct,
        textLogChannel,
        guild
    );
});

// Botが起動したときの処理
client.once(Events.Ready, async () => {
    const userLabel = client.user
        ? (client.user.discriminator && client.user.discriminator !== '0'
            ? `${client.user.username}#${client.user.discriminator}`
            : client.user.username)
        : 'Unknown';
    console.log(`${userLabel}でログインしました。`);
    for (const [guildId, settings] of settingsByGuild) {
        if (guildId === 'example_server_id') continue; // Configの例示はスキップ
        const guild = client.guilds.get(guildId);
        if (!guild) {
            console.warn(`設定されたサーバーにBotが参加していません: ${guildId}`);
            continue;
        }
        const role = guild.roles.get(settings.role_id)
            ?? await guild.fetchRole(settings.role_id).catch(() => null);
        if (!role) {
            console.error(`ロールが見つかりません (server: ${guildId})`);
        }
        const logChannel = guild.channels.get(settings.log_channel_id)
            ?? await client.channels.fetch(settings.log_channel_id).catch(() => null);
        if (!logChannel) {
            console.error(`ログチャンネルが見つかりません (server: ${guildId})`);
        }
    }
});

// Botを起動
client.login(token).catch(error => {
    console.error('ログイン中にエラーが発生しました:', error);
});
