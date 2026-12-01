import crypto from "node:crypto";
import type { IncomingMessage } from "node:http";
import type { Server } from "node:http";
import express, {
  type Response as ExpressResponse,
  type Router,
} from "express";
import { WebSocket, WebSocketServer } from "ws";
import {
  DEFAULT_MODERATION_MODEL,
  MAX_DISCUSSION_MESSAGE_LENGTH,
  moderateMessage,
  normalizeMessageText,
  type ModerationResult,
} from "../src/discussion/moderation.ts";
import {
  CLASS_OPTIONS,
  DISCORD_CHANNELS,
  REACTION_EMOJIS,
  createInitialMessages,
  type DiscordMessage,
  type ModerationLogEntry,
  type ModerationStatusInfo,
  type StudentPresence,
} from "../src/discussion/discordTypes.ts";

const VALID_CHANNEL_IDS = new Set(DISCORD_CHANNELS.map((c) => c.id));
const VALID_BUDDIES = new Set([
  "fox",
  "owl",
  "cat",
  "rabbit",
  "panda",
  "dragon",
  "axolotl",
  "penguin",
]);
const VALID_STATUSES = new Set<StudentPresence["status"]>([
  "focusing",
  "solving",
  "break",
]);
const VALID_REACTIONS = new Set<string>(REACTION_EMOJIS);
const VALID_CLASSES = new Set<string>(CLASS_OPTIONS);

const MAX_MESSAGES_PER_CHANNEL = 120;
const MAX_MODERATION_LOG = 40;
const MIN_SEND_INTERVAL_MS = 1200;

interface ConnectedClient {
  ws?: WebSocket;
  sse?: ExpressResponse;
  isAlive: boolean;
  presence: StudentPresence;
  lastSendAt: number;
  lastTypingAt: number;
}

export interface DiscussionEnv {
  moderationApiKey: string;
  moderationModel: string;
}

export function readDiscussionEnv(): DiscussionEnv {
  // Strictly reads the SEPARATE Groq key dedicated to Discussion moderation.
  // Never falls back to GROQ_API_KEY (which belongs solely to the AI Tutor).
  const apiKey = (process.env.GROQ_MODERATION_API_KEY || "").trim();
  const model = (
    process.env.GROQ_MODERATION_MODEL || DEFAULT_MODERATION_MODEL
  ).trim();
  return {
    moderationApiKey: apiKey,
    moderationModel: model || DEFAULT_MODERATION_MODEL,
  };
}

function sanitizeAlias(raw: unknown, fallback = "Học sinh"): string {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 28);
  return cleaned || fallback;
}

function sanitizeClass(raw: unknown): string {
  if (typeof raw === "string" && VALID_CLASSES.has(raw.trim())) {
    return raw.trim();
  }
  return "THCS";
}

function sanitizeBuddy(raw: unknown): string {
  if (typeof raw === "string" && VALID_BUDDIES.has(raw)) {
    return raw;
  }
  return "fox";
}

function sanitizeStatus(raw: unknown): StudentPresence["status"] {
  if (
    typeof raw === "string" &&
    VALID_STATUSES.has(raw as StudentPresence["status"])
  ) {
    return raw as StudentPresence["status"];
  }
  return "focusing";
}

export class DiscussionHub {
  private messagesByChannel: Record<string, DiscordMessage[]>;
  private moderationLog: ModerationLogEntry[] = [];
  private checkedCount = 0;
  private blockedCount = 0;
  private clients = new Map<string, ConnectedClient>();
  private apiRateMap = new Map<string, { start: number; count: number }>();

  constructor() {
    this.messagesByChannel = createInitialMessages();
  }

  private getEnv(): DiscussionEnv {
    return readDiscussionEnv();
  }

  public getModerationStatus(): ModerationStatusInfo {
    const env = this.getEnv();
    const groqConfigured =
      Boolean(env.moderationApiKey) &&
      !env.moderationApiKey.startsWith("YOUR_");
    return {
      groqConfigured,
      engine: groqConfigured ? "groq" : "rules",
      model: env.moderationModel,
      checkedCount: this.checkedCount,
      blockedCount: this.blockedCount,
    };
  }

  public getPresenceList(): StudentPresence[] {
    const env = this.getEnv();
    const groqConfigured =
      Boolean(env.moderationApiKey) &&
      !env.moderationApiKey.startsWith("YOUR_");

    const bot: StudentPresence = {
      clientId: "system-automod",
      alias: "Groq AutoMod",
      className: groqConfigured ? env.moderationModel : "Bộ lọc an toàn",
      buddy: "owl",
      status: "focusing",
      channelId: "noi-quy",
      isBot: true,
      roleLabel: groqConfigured ? "Groq AI" : "AutoMod",
    };

    const liveMembers = Array.from(this.clients.values()).map(
      (c) => c.presence,
    );
    return [bot, ...liveMembers];
  }

  public getChannelMessages(channelId: string): DiscordMessage[] {
    const validId = VALID_CHANNEL_IDS.has(channelId) ? channelId : "tu-hoc";
    return this.messagesByChannel[validId] || [];
  }

  public getChannelCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const ch of DISCORD_CHANNELS) {
      counts[ch.id] = (this.messagesByChannel[ch.id] || []).length;
    }
    return counts;
  }

  public async runModeration(
    text: string,
    channelId: string,
    alias: string,
  ): Promise<ModerationResult> {
    const env = this.getEnv();
    const channel = DISCORD_CHANNELS.find((c) => c.id === channelId);
    const result = await moderateMessage(text, {
      apiKey: env.moderationApiKey,
      model: env.moderationModel,
      channelName: channel?.slug || channelId,
    });

    this.checkedCount += 1;
    if (result.decision === "block") {
      this.blockedCount += 1;
    }

    const entry: ModerationLogEntry = {
      id: crypto.randomUUID(),
      channelId,
      alias,
      decision: result.decision,
      category: result.category,
      reason: result.reason,
      engine: result.engine,
      createdAt: new Date().toISOString(),
    };
    this.moderationLog.unshift(entry);
    if (this.moderationLog.length > MAX_MODERATION_LOG) {
      this.moderationLog.length = MAX_MODERATION_LOG;
    }

    return result;
  }

  private sendToClient(client: ConnectedClient, payload: unknown): void {
    const serialized = JSON.stringify(payload);
    if (client.ws && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    } else if (client.sse && !client.sse.writableEnded) {
      client.sse.write(`data: ${serialized}\n\n`);
    }
  }

  private send(ws: WebSocket, payload: unknown): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  private broadcastAll(payload: unknown, excludeClientId?: string): void {
    const serialized = JSON.stringify(payload);
    for (const [id, client] of this.clients) {
      if (excludeClientId && id === excludeClientId) continue;
      if (client.ws && client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(serialized);
      } else if (client.sse && !client.sse.writableEnded) {
        client.sse.write(`data: ${serialized}\n\n`);
      }
    }
  }

  private broadcastPresence(): void {
    this.broadcastAll({
      type: "presence:updated",
      members: this.getPresenceList(),
      onlineCount: this.clients.size,
    });
  }

  private broadcastModerationMeta(): void {
    this.broadcastAll({
      type: "moderation:updated",
      moderationStatus: this.getModerationStatus(),
      moderationLog: this.moderationLog.slice(0, 15),
    });
  }

  public handleConnection(ws: WebSocket, _req: IncomingMessage): void {
    const clientId = crypto.randomUUID();
    const client: ConnectedClient = {
      ws,
      isAlive: true,
      presence: {
        clientId,
        alias: "Học sinh",
        className: "8A",
        buddy: "fox",
        status: "focusing",
        channelId: "tu-hoc",
      },
      lastSendAt: 0,
      lastTypingAt: 0,
    };
    this.clients.set(clientId, client);

    ws.on("pong", () => {
      client.isAlive = true;
    });

    this.send(ws, {
      type: "init",
      clientId,
      channels: DISCORD_CHANNELS,
      activeChannelId: client.presence.channelId,
      messages: this.getChannelMessages(client.presence.channelId),
      channelCounts: this.getChannelCounts(),
      members: this.getPresenceList(),
      onlineCount: this.clients.size,
      moderationStatus: this.getModerationStatus(),
      moderationLog: this.moderationLog.slice(0, 15),
    });

    this.broadcastPresence();

    ws.on("message", (raw) => {
      void this.onClientMessage(clientId, raw.toString("utf-8"));
    });

    ws.on("close", () => {
      this.clients.delete(clientId);
      this.broadcastPresence();
    });

    ws.on("error", () => {
      this.clients.delete(clientId);
    });
  }

  private async onClientMessage(
    clientId: string,
    rawString: string,
  ): Promise<void> {
    const client = this.clients.get(clientId);
    if (!client) return;
    if (rawString.length > 8192) {
      this.sendToClient(client, {
        type: "error",
        message: "Dữ liệu gửi lên vượt quá giới hạn cho phép.",
      });
      return;
    }

    let event: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawString);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return;
      }
      event = parsed as Record<string, unknown>;
    } catch {
      return;
    }

    switch (event.type) {
      case "profile:update": {
        client.presence = {
          ...client.presence,
          alias: sanitizeAlias(event.alias, client.presence.alias),
          className: sanitizeClass(event.className),
          buddy: sanitizeBuddy(event.buddy),
          status: sanitizeStatus(event.status),
        };
        this.broadcastPresence();
        break;
      }

      case "channel:switch": {
        const channelId =
          typeof event.channelId === "string" &&
          VALID_CHANNEL_IDS.has(event.channelId)
            ? event.channelId
            : "tu-hoc";
        client.presence.channelId = channelId;
        this.sendToClient(client, {
          type: "channel:sync",
          channelId,
          messages: this.getChannelMessages(channelId),
          channelCounts: this.getChannelCounts(),
        });
        this.broadcastPresence();
        break;
      }

      case "typing": {
        const now = Date.now();
        if (now - client.lastTypingAt < 1500) return;
        client.lastTypingAt = now;
        const channelId =
          typeof event.channelId === "string" &&
          VALID_CHANNEL_IDS.has(event.channelId)
            ? event.channelId
            : client.presence.channelId;
        this.broadcastAll(
          {
            type: "typing",
            channelId,
            clientId,
            alias: client.presence.alias,
          },
          clientId,
        );
        break;
      }

      case "message:send": {
        const now = Date.now();
        if (now - client.lastSendAt < MIN_SEND_INTERVAL_MS) {
          this.sendToClient(client, {
            type: "message:rejected",
            reason: "Bạn gửi hơi nhanh. Vui lòng đợi 1 giây rồi gửi tiếp.",
            category: "spam",
            engine: "rules",
          });
          return;
        }
        client.lastSendAt = now;

        const channelId =
          typeof event.channelId === "string" &&
          VALID_CHANNEL_IDS.has(event.channelId)
            ? event.channelId
            : client.presence.channelId;

        const body = normalizeMessageText(
          typeof event.body === "string" ? event.body : "",
        );

        const modResult = await this.runModeration(
          body,
          channelId,
          client.presence.alias,
        );
        this.broadcastModerationMeta();

        if (modResult.decision === "block") {
          this.sendToClient(client, {
            type: "message:rejected",
            reason: modResult.reason,
            category: modResult.category,
            engine: modResult.engine,
            model: modResult.model,
          });
          return;
        }

        const list = this.messagesByChannel[channelId] || [];
        let replyTo: DiscordMessage["replyTo"] = null;
        if (typeof event.replyToId === "string" && event.replyToId) {
          const target = list.find((m) => m.id === event.replyToId);
          if (target) {
            replyTo = {
              id: target.id,
              alias: target.alias,
              excerpt: target.body.slice(0, 96),
            };
          }
        }

        const message: DiscordMessage = {
          id: crypto.randomUUID(),
          channelId,
          authorId: clientId,
          alias: client.presence.alias,
          className: client.presence.className,
          buddy: client.presence.buddy,
          body,
          createdAt: new Date().toISOString(),
          pinned: false,
          replyTo,
          reactions: {},
          moderation: {
            engine: modResult.engine,
            category: modResult.category,
            label:
              modResult.engine === "groq"
                ? "Groq AI đã duyệt"
                : "Đã kiểm duyệt",
          },
        };

        list.push(message);
        if (list.length > MAX_MESSAGES_PER_CHANNEL) {
          list.splice(0, list.length - MAX_MESSAGES_PER_CHANNEL);
        }
        this.messagesByChannel[channelId] = list;

        this.broadcastAll({
          type: "message:created",
          channelId,
          message,
          channelCounts: this.getChannelCounts(),
        });
        break;
      }

      case "message:react": {
        const channelId =
          typeof event.channelId === "string" &&
          VALID_CHANNEL_IDS.has(event.channelId)
            ? event.channelId
            : client.presence.channelId;
        const messageId =
          typeof event.messageId === "string" ? event.messageId : "";
        const emoji = typeof event.emoji === "string" ? event.emoji : "";
        if (!messageId || !VALID_REACTIONS.has(emoji)) return;

        const list = this.messagesByChannel[channelId] || [];
        const msg = list.find((m) => m.id === messageId);
        if (!msg) return;

        const current = msg.reactions[emoji] || [];
        if (current.includes(clientId)) {
          msg.reactions[emoji] = current.filter((id) => id !== clientId);
          if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
        } else {
          msg.reactions[emoji] = [...current, clientId];
        }

        this.broadcastAll({
          type: "message:updated",
          channelId,
          message: msg,
        });
        break;
      }

      case "message:pin": {
        const channelId =
          typeof event.channelId === "string" &&
          VALID_CHANNEL_IDS.has(event.channelId)
            ? event.channelId
            : client.presence.channelId;
        const messageId =
          typeof event.messageId === "string" ? event.messageId : "";
        const list = this.messagesByChannel[channelId] || [];
        const msg = list.find((m) => m.id === messageId);
        if (!msg) return;
        msg.pinned = !msg.pinned;
        this.broadcastAll({
          type: "message:updated",
          channelId,
          message: msg,
        });
        break;
      }

      case "message:delete": {
        const channelId =
          typeof event.channelId === "string" &&
          VALID_CHANNEL_IDS.has(event.channelId)
            ? event.channelId
            : client.presence.channelId;
        const messageId =
          typeof event.messageId === "string" ? event.messageId : "";
        const list = this.messagesByChannel[channelId] || [];
        const idx = list.findIndex(
          (m) => m.id === messageId && m.authorId === clientId,
        );
        if (idx < 0) return;
        list.splice(idx, 1);
        this.broadcastAll({
          type: "message:deleted",
          channelId,
          messageId,
          channelCounts: this.getChannelCounts(),
        });
        break;
      }

      case "message:report": {
        const channelId =
          typeof event.channelId === "string" &&
          VALID_CHANNEL_IDS.has(event.channelId)
            ? event.channelId
            : client.presence.channelId;
        const messageId =
          typeof event.messageId === "string" ? event.messageId : "";
        const list = this.messagesByChannel[channelId] || [];
        const idx = list.findIndex((m) => m.id === messageId);
        if (idx < 0) return;
        const target = list[idx];
        // Re-evaluate reported message through Groq moderation
        const recheck = await this.runModeration(
          target.body,
          channelId,
          `Báo cáo · ${target.alias}`,
        );
        this.broadcastModerationMeta();
        if (recheck.decision === "block" && !target.authorId.startsWith("system-")) {
          list.splice(idx, 1);
          this.broadcastAll({
            type: "message:deleted",
            channelId,
            messageId,
            channelCounts: this.getChannelCounts(),
          });
          this.sendToClient(client, {
            type: "notice",
            message:
              "Hệ thống kiểm duyệt đã xác nhận báo cáo và gỡ tin nhắn vi phạm.",
          });
        } else {
          this.sendToClient(client, {
            type: "notice",
            message:
              "Đã chuyển tin nhắn cho hệ thống kiểm duyệt kiểm tra lại. Cảm ơn bạn đã giữ phòng an toàn.",
          });
        }
        break;
      }
    }
  }

  private checkApiRateLimit(ip: string): boolean {
    const now = Date.now();
    const windowMs = 60_000;
    const entry = this.apiRateMap.get(ip);
    if (!entry || now - entry.start > windowMs) {
      this.apiRateMap.set(ip, { start: now, count: 1 });
      return true;
    }
    if (entry.count >= 40) return false;
    entry.count += 1;
    return true;
  }

  public createRouter(): Router {
    const router = express.Router();

    router.get("/discussion/health", (_req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.json({
        ok: true,
        channels: DISCORD_CHANNELS.length,
        online: this.clients.size,
        moderation: this.getModerationStatus(),
      });
    });

    router.post("/moderate", async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const ip = req.ip || "unknown";
      if (!this.checkApiRateLimit(ip)) {
        res.status(429).json({
          error: "Bạn gửi yêu cầu kiểm duyệt quá nhanh. Hãy thử lại sau ít giây.",
        });
        return;
      }

      const body = req.body as {
        text?: unknown;
        channelId?: unknown;
        alias?: unknown;
      };
      if (typeof body?.text !== "string") {
        res.status(400).json({ error: "Thiếu nội dung cần kiểm duyệt." });
        return;
      }
      if (body.text.length > MAX_DISCUSSION_MESSAGE_LENGTH + 200) {
        res.status(413).json({ error: "Nội dung kiểm duyệt quá dài." });
        return;
      }

      const channelId =
        typeof body.channelId === "string" && VALID_CHANNEL_IDS.has(body.channelId)
          ? body.channelId
          : "tu-hoc";
      const alias = sanitizeAlias(body.alias, "Học sinh");

      const result = await this.runModeration(body.text, channelId, alias);
      this.broadcastModerationMeta();
      res.json(result);
    });

    // Server-Sent Events stream (real-time fallback when WS upgrade is blocked by proxy)
    router.get("/discussion/events", (req, res) => {
      const requestedId =
        typeof req.query.clientId === "string" &&
        /^[A-Za-z0-9_-]{6,64}$/.test(req.query.clientId)
          ? req.query.clientId
          : crypto.randomUUID();
      const channelId =
        typeof req.query.channelId === "string" &&
        VALID_CHANNEL_IDS.has(req.query.channelId)
          ? req.query.channelId
          : "tu-hoc";

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-store, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();

      const client: ConnectedClient = {
        sse: res,
        isAlive: true,
        presence: {
          clientId: requestedId,
          alias: sanitizeAlias(req.query.alias, "Học sinh"),
          className: sanitizeClass(req.query.className),
          buddy: sanitizeBuddy(req.query.buddy),
          status: sanitizeStatus(req.query.status),
          channelId,
        },
        lastSendAt: 0,
        lastTypingAt: 0,
      };
      this.clients.set(requestedId, client);

      this.sendToClient(client, {
        type: "init",
        clientId: requestedId,
        channels: DISCORD_CHANNELS,
        activeChannelId: channelId,
        messages: this.getChannelMessages(channelId),
        channelCounts: this.getChannelCounts(),
        members: this.getPresenceList(),
        onlineCount: this.clients.size,
        moderationStatus: this.getModerationStatus(),
        moderationLog: this.moderationLog.slice(0, 15),
      });
      this.broadcastPresence();

      const keepAlive = setInterval(() => {
        if (res.writableEnded) {
          clearInterval(keepAlive);
          return;
        }
        res.write(": keepalive\n\n");
      }, 15_000);

      req.on("close", () => {
        clearInterval(keepAlive);
        if (this.clients.get(requestedId)?.sse === res) {
          this.clients.delete(requestedId);
          this.broadcastPresence();
        }
      });
    });

    // Full snapshot state endpoint for initial hydration / proxy fallback
    router.get("/discussion/state", (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const channelId =
        typeof req.query.channelId === "string" &&
        VALID_CHANNEL_IDS.has(req.query.channelId)
          ? req.query.channelId
          : "tu-hoc";
      res.json({
        channelId,
        messages: this.getChannelMessages(channelId),
        messagesByChannel: this.messagesByChannel,
        channelCounts: this.getChannelCounts(),
        members: this.getPresenceList(),
        onlineCount: this.clients.size,
        moderationStatus: this.getModerationStatus(),
        moderationLog: this.moderationLog.slice(0, 15),
      });
    });

    router.post("/discussion/messages", async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const ip = req.ip || "unknown";
      if (!this.checkApiRateLimit(ip)) {
        res.status(429).json({
          ok: false,
          reason: "Bạn gửi hơi nhanh. Vui lòng đợi ít giây rồi thử lại.",
          category: "spam",
          engine: "rules",
        });
        return;
      }

      const payload = (req.body || {}) as Record<string, unknown>;
      const channelId =
        typeof payload.channelId === "string" &&
        VALID_CHANNEL_IDS.has(payload.channelId)
          ? payload.channelId
          : "tu-hoc";
      const body = normalizeMessageText(
        typeof payload.body === "string" ? payload.body : "",
      );
      const authorId =
        typeof payload.clientId === "string" &&
        /^[A-Za-z0-9_-]{4,64}$/.test(payload.clientId)
          ? payload.clientId
          : crypto.randomUUID();
      const alias = sanitizeAlias(payload.alias, "Học sinh");
      const className = sanitizeClass(payload.className);
      const buddy = sanitizeBuddy(payload.buddy);

      const modResult = await this.runModeration(body, channelId, alias);
      this.broadcastModerationMeta();
      if (modResult.decision === "block") {
        res.status(422).json({
          ok: false,
          reason: modResult.reason,
          category: modResult.category,
          engine: modResult.engine,
          model: modResult.model,
        });
        return;
      }

      const list = this.messagesByChannel[channelId] || [];
      const incomingId =
        typeof payload.id === "string" &&
        /^[A-Za-z0-9_-]{8,64}$/.test(payload.id)
          ? payload.id
          : crypto.randomUUID();

      const existing = list.find((m) => m.id === incomingId);
      if (existing) {
        res.json({
          ok: true,
          message: existing,
          channelCounts: this.getChannelCounts(),
          moderationStatus: this.getModerationStatus(),
        });
        return;
      }

      let replyTo: DiscordMessage["replyTo"] = null;
      if (typeof payload.replyToId === "string" && payload.replyToId) {
        const target = list.find((m) => m.id === payload.replyToId);
        if (target) {
          replyTo = {
            id: target.id,
            alias: target.alias,
            excerpt: target.body.slice(0, 96),
          };
        }
      }

      const message: DiscordMessage = {
        id: incomingId,
        channelId,
        authorId,
        alias,
        className,
        buddy,
        body,
        createdAt: new Date().toISOString(),
        pinned: false,
        replyTo,
        reactions: {},
        moderation: {
          engine: modResult.engine,
          category: modResult.category,
          label:
            modResult.engine === "groq"
              ? "Groq AI đã duyệt"
              : "Đã kiểm duyệt",
        },
      };

      list.push(message);
      if (list.length > MAX_MESSAGES_PER_CHANNEL) {
        list.splice(0, list.length - MAX_MESSAGES_PER_CHANNEL);
      }
      this.messagesByChannel[channelId] = list;

      this.broadcastAll({
        type: "message:created",
        channelId,
        message,
        channelCounts: this.getChannelCounts(),
      });

      res.json({
        ok: true,
        message,
        channelCounts: this.getChannelCounts(),
        moderationStatus: this.getModerationStatus(),
      });
    });

    router.post("/discussion/react", (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const payload = (req.body || {}) as Record<string, unknown>;
      const channelId =
        typeof payload.channelId === "string" &&
        VALID_CHANNEL_IDS.has(payload.channelId)
          ? payload.channelId
          : "tu-hoc";
      const messageId =
        typeof payload.messageId === "string" ? payload.messageId : "";
      const emoji = typeof payload.emoji === "string" ? payload.emoji : "";
      const actorId =
        typeof payload.clientId === "string" && payload.clientId
          ? payload.clientId.slice(0, 64)
          : "";
      if (!messageId || !actorId || !VALID_REACTIONS.has(emoji)) {
        res.status(400).json({ ok: false });
        return;
      }
      const list = this.messagesByChannel[channelId] || [];
      const msg = list.find((m) => m.id === messageId);
      if (!msg) {
        res.status(404).json({ ok: false });
        return;
      }
      const current = msg.reactions[emoji] || [];
      if (current.includes(actorId)) {
        msg.reactions[emoji] = current.filter((id) => id !== actorId);
        if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
      } else {
        msg.reactions[emoji] = [...current, actorId];
      }
      this.broadcastAll({ type: "message:updated", channelId, message: msg });
      res.json({ ok: true, message: msg });
    });

    router.post("/discussion/pin", (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const payload = (req.body || {}) as Record<string, unknown>;
      const channelId =
        typeof payload.channelId === "string" &&
        VALID_CHANNEL_IDS.has(payload.channelId)
          ? payload.channelId
          : "tu-hoc";
      const messageId =
        typeof payload.messageId === "string" ? payload.messageId : "";
      const list = this.messagesByChannel[channelId] || [];
      const msg = list.find((m) => m.id === messageId);
      if (!msg) {
        res.status(404).json({ ok: false });
        return;
      }
      msg.pinned = !msg.pinned;
      this.broadcastAll({ type: "message:updated", channelId, message: msg });
      res.json({ ok: true, message: msg });
    });

    router.post("/discussion/delete", (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const payload = (req.body || {}) as Record<string, unknown>;
      const channelId =
        typeof payload.channelId === "string" &&
        VALID_CHANNEL_IDS.has(payload.channelId)
          ? payload.channelId
          : "tu-hoc";
      const messageId =
        typeof payload.messageId === "string" ? payload.messageId : "";
      const actorId =
        typeof payload.clientId === "string" ? payload.clientId : "";
      const list = this.messagesByChannel[channelId] || [];
      const idx = list.findIndex(
        (m) => m.id === messageId && m.authorId === actorId,
      );
      if (idx < 0) {
        res.status(404).json({ ok: false });
        return;
      }
      list.splice(idx, 1);
      this.broadcastAll({
        type: "message:deleted",
        channelId,
        messageId,
        channelCounts: this.getChannelCounts(),
      });
      res.json({ ok: true, channelCounts: this.getChannelCounts() });
    });

    router.post("/discussion/report", async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const payload = (req.body || {}) as Record<string, unknown>;
      const channelId =
        typeof payload.channelId === "string" &&
        VALID_CHANNEL_IDS.has(payload.channelId)
          ? payload.channelId
          : "tu-hoc";
      const messageId =
        typeof payload.messageId === "string" ? payload.messageId : "";
      const list = this.messagesByChannel[channelId] || [];
      const idx = list.findIndex((m) => m.id === messageId);
      if (idx < 0) {
        res.status(404).json({ ok: false });
        return;
      }
      const target = list[idx];
      const recheck = await this.runModeration(
        target.body,
        channelId,
        `Báo cáo · ${target.alias}`,
      );
      this.broadcastModerationMeta();
      if (
        recheck.decision === "block" &&
        !target.authorId.startsWith("system-")
      ) {
        list.splice(idx, 1);
        this.broadcastAll({
          type: "message:deleted",
          channelId,
          messageId,
          channelCounts: this.getChannelCounts(),
        });
        res.json({
          ok: true,
          removed: true,
          notice:
            "Hệ thống kiểm duyệt đã xác nhận báo cáo và gỡ tin nhắn vi phạm.",
        });
        return;
      }
      res.json({
        ok: true,
        removed: false,
        notice:
          "Đã chuyển tin nhắn cho hệ thống kiểm duyệt kiểm tra lại. Cảm ơn bạn đã giữ phòng an toàn.",
      });
    });

    router.post("/discussion/profile", (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const payload = (req.body || {}) as Record<string, unknown>;
      const clientId =
        typeof payload.clientId === "string" ? payload.clientId : "";
      const client = this.clients.get(clientId);
      if (client) {
        client.presence = {
          ...client.presence,
          alias: sanitizeAlias(payload.alias, client.presence.alias),
          className: sanitizeClass(payload.className),
          buddy: sanitizeBuddy(payload.buddy),
          status: sanitizeStatus(payload.status),
          channelId:
            typeof payload.channelId === "string" &&
            VALID_CHANNEL_IDS.has(payload.channelId)
              ? payload.channelId
              : client.presence.channelId,
        };
        this.broadcastPresence();
      }
      res.json({ ok: true });
    });

    router.post("/discussion/typing", (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const payload = (req.body || {}) as Record<string, unknown>;
      const clientId =
        typeof payload.clientId === "string" ? payload.clientId : "";
      const channelId =
        typeof payload.channelId === "string" &&
        VALID_CHANNEL_IDS.has(payload.channelId)
          ? payload.channelId
          : "tu-hoc";
      const alias = sanitizeAlias(payload.alias, "Học sinh");
      this.broadcastAll(
        { type: "typing", channelId, clientId, alias },
        clientId || undefined,
      );
      res.json({ ok: true });
    });

    return router;
  }

  public attachWebSocket(server: Server, paths: string[]): WebSocketServer {
    const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
    const allowed = new Set(paths.map((p) => p.replace(/\/+$/, "")));

    server.on("upgrade", (req, socket, head) => {
      const rawUrl = req.url || "/";
      let pathname = "/";
      try {
        pathname = new URL(rawUrl, "http://localhost").pathname.replace(
          /\/+$/,
          "",
        );
      } catch {
        return;
      }

      if (!allowed.has(pathname)) {
        return;
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    });

    wss.on("connection", (ws, req) => {
      this.handleConnection(ws, req);
    });

    // Heartbeat to keep WebSockets alive through Cloud Run / reverse proxies
    const heartbeat = setInterval(() => {
      for (const [id, client] of this.clients) {
        if (!client.ws) continue;
        if (!client.isAlive) {
          client.ws.terminate();
          this.clients.delete(id);
          this.broadcastPresence();
          continue;
        }
        client.isAlive = false;
        try {
          client.ws.ping();
        } catch {
          /* ignore */
        }
      }
    }, 25_000);

    wss.on("close", () => {
      clearInterval(heartbeat);
    });

    return wss;
  }
}
