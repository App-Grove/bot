import type { Guild, Message, Role, TextBasedChannel, User } from '@fluxerjs/core';

function formatUserLabel(user: User): string {
    return user.discriminator && user.discriminator !== '0'
        ? `${user.username}#${user.discriminator}`
        : user.username;
}

export async function validateKeyword(
    message: Message,
    regex_keyword: RegExp,
    role: Role | null,
    introduction_channel_id: string,
    dm_message_wrong: string,
    dm_message_correct: string,
    log_channel: TextBasedChannel | null,
    guild: Guild | null = message.guild
) {
    const serverLabel = guild
        ? `${guild.name} (${guild.id})`
        : 'サーバー不明';
    const logPrefix = `[${serverLabel}]`;

    if (role == null) {
        console.warn(`${logPrefix} ロールが取得されていません。`);
        return;
    }
    if (message.channelId !== introduction_channel_id) return;

    const authorLabel = formatUserLabel(message.author);
    const member = message.member
        ?? (guild ? await guild.fetchMember(message.author.id).catch(() => null) : null);
    const displayName = member?.displayName ?? message.author.globalName ?? message.author.username;

    let dm_message: string;
    if (regex_keyword.test(message.content)) {
        if (member == null) {
            console.error(`${logPrefix} ロールを付与するメンバーが見つかりません:`, authorLabel);
            return;
        }
        try {
            await member.roles.add(role);
            if (log_channel) {
                try {
                    await log_channel.send(`**${authorLabel}** が合言葉を正しく入力しました。`);
                } catch (error) {
                    console.error(`${logPrefix} ログチャンネルへのメッセージ送信に失敗しました:`, error);
                }
            }
        } catch (error) {
            console.error(`${logPrefix} ロールの付与に失敗しました:`, error);
        }
        dm_message = dm_message_correct.replace('{name}', displayName);
    } else {
        console.log(`${logPrefix} キーワードが一致しません:`, message.content);
        dm_message = dm_message_wrong.replace('{name}', displayName);
        if (log_channel) {
            try {
                await log_channel.send(`**${authorLabel}** が合言葉を間違えて入力しました。`);
            } catch (error) {
                console.error(`${logPrefix} ログチャンネルへのメッセージ送信に失敗しました:`, error);
            }
        }
    }
    try {
        await message.author.send(dm_message);
    } catch (error) {
        console.error(`${logPrefix} DMの送信に失敗しました:`, error);
    }
}
