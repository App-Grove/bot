import type {Message, Role, TextChannel} from 'discord.js';

export async function validateKeyword(
    message: Message,
    regex_keyword: RegExp,
    role: Role | null,
    introduction_channel_id: string,
    dm_message_wrong: string,
    dm_message_correct: string,
    log_channel: TextChannel | null
) {
    const serverLabel = message.guild
        ? `${message.guild.name} (${message.guild.id})`
        : 'サーバー不明';
    const logPrefix = `[${serverLabel}]`;

    if (role == null) {
        console.warn(`${logPrefix} ロールが取得されていません。`);
        return;
    }
    if (message.channelId !== introduction_channel_id) return;

    let dm_message: string;
    if (regex_keyword.test(message.content)) {
        const member = message.member;
        if (member == null) {
            console.error(`${logPrefix} ロールを付与するメンバーが見つかりません:`, message.author.tag);
            return;
        }
        try {
            await member.roles.add(role);
            if (log_channel) {
                try {
                    await log_channel.send(`**${message.author.tag}** が合言葉を正しく入力しました。`);
                } catch (error) {
                    console.error(`${logPrefix} ログチャンネルへのメッセージ送信に失敗しました:`, error);
                }
            }
        } catch (error) {
            console.error(`${logPrefix} ロールの付与に失敗しました:`, error);
        }
        dm_message = dm_message_correct.replace('{name}', message.author.displayName);
    } else {
        console.log(`${logPrefix} キーワードが一致しません:`, message.content);
        dm_message = dm_message_wrong.replace('{name}', message.author.displayName);
        if (log_channel) {
            try {
                await log_channel.send(`**${message.author.tag}** が合言葉を間違えて入力しました。`);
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
