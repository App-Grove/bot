/** Settings that apply to one Discord server (guild). */
export type GuildConfig = {
    log_channel_id: string;
    introduction_channel_id: string;
    role_id: string;
    keyword: string;
    dm_message_wrong: string;
    dm_message_correct: string;
};

/** Server IDs mapped to their independent settings. */
export type Config = {
    servers: Record<string, GuildConfig>;
};
