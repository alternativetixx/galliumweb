export const OFFLINE_THRESHOLD_MS = 5 * 60 * 1000 + 30 * 1000;

type BotLike = {
  status?: string | null;
  last_ping?: string | null;
};

export const getEffectiveBotStatus = (
  bot: BotLike | null | undefined,
  manualStatus?: string | null,
): "online" | "offline" | "maintenance" => {
  if (manualStatus === "maintenance") return "maintenance";
  if (!bot?.last_ping) return "offline";

  const lastPing = new Date(bot.last_ping).getTime();
  if (!Number.isFinite(lastPing)) return "offline";

  if (Date.now() - lastPing > OFFLINE_THRESHOLD_MS) return "offline";
  if (bot.status === "offline") return "offline";
  return "online";
};

export const getStatusAgeMs = (lastPing?: string | null) => {
  if (!lastPing) return Number.POSITIVE_INFINITY;
  const ts = new Date(lastPing).getTime();
  if (!Number.isFinite(ts)) return Number.POSITIVE_INFINITY;
  return Date.now() - ts;
};
