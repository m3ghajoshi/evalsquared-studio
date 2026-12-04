import { boolean, integer, jsonb, pgTable, real, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** The production line, same as Studio on claude.ai. */
export const STAGES = ["idea", "script", "record", "animate", "package", "posted"] as const;
export type Stage = (typeof STAGES)[number];

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** One card on the board. Free-form step data (pkg, shorts, review...) lives in `data`. */
export const episodes = pgTable("episodes", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  pitch: text("pitch").notNull().default(""),
  notes: text("notes").notNull().default(""),
  /** Script style, chosen when the card moves to Script: Engaging | Educational | Conversational */
  kind: text("kind"),
  stage: text("stage").$type<Stage>().notNull().default("idea"),
  /** Animation skill picked for Make, e.g. "ted-ed-style-video" */
  animSkill: text("anim_skill"),
  script: text("script").notNull().default(""),
  /** Folder name for this episode's files (e.g. "RSA2048"), also used as the storage prefix in exports */
  folder: text("folder"),
  archived: boolean("archived").notNull().default(false),
  data: jsonb("data").$type<EpisodeData>().notNull().default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type EpisodeData = {
  pkg?: { titles?: string[]; title?: string; description?: string; tags?: string; thumbNotes?: string };
  shorts?: { title: string; caption: string; assetId?: string }[];
  review?: { checks?: Record<string, boolean>; notes?: string };
  post?: { youtubeUrl?: string; date?: string };
  chosenTakeId?: string;
  /** Link to the full script with scene cues (e.g. its Google Doc tab) */
  scriptDoc?: string;
  /** Original file names from the creator's folder, for files not uploaded yet */
  files?: { video?: string; thumbnail?: string; takes?: string[]; shorts?: string[] };
  /** Set when an episode came from another system (e.g. the claude.ai Studio prototype) */
  importedFrom?: string;
  mainVideoAssetId?: string;
  thumbnailAssetId?: string;
};

/** Every file: takes, renders, thumbnails, Shorts, scripts. Bytes live in object storage. */
export const assets = pgTable("assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  episodeId: uuid("episode_id").notNull().references(() => episodes.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"take" | "video" | "short" | "thumbnail" | "preview" | "doc" | "other">().notNull(),
  storageKey: text("storage_key").notNull(),
  fileName: text("file_name").notNull(),
  mime: text("mime").notNull().default("application/octet-stream"),
  bytes: integer("bytes").notNull().default(0),
  durationSec: real("duration_sec"),
  /** Which skill run produced it, if any */
  runId: uuid("run_id"),
  /** Light streamable copy (540p H.264, faststart) and a poster frame, made by the worker for videos */
  previewKey: text("preview_key"),
  posterKey: text("poster_key"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * A skill run is also the job queue. The worker claims queued rows with
 * FOR UPDATE SKIP LOCKED, so no extra queue service is needed to start.
 */
export const skillRuns = pgTable("skill_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  episodeId: uuid("episode_id").notNull().references(() => episodes.id, { onDelete: "cascade" }),
  skill: text("skill").notNull(),
  /** "<provider>:<model-id>", e.g. "anthropic:claude-opus-5-5" */
  model: text("model").notNull(),
  instructions: text("instructions").notNull().default(""),
  status: text("status").$type<"queued" | "running" | "done" | "failed">().notNull().default("queued"),
  /** Event log shown in the UI: tool calls, model text, errors */
  log: jsonb("log").$type<RunEvent[]>().notNull().default([]),
  summary: text("summary"),
  error: text("error"),
  lockedBy: text("locked_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
});

/** In-app chat: one thread per episode (or more), any model, with your skills on hand. */
export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  episodeId: uuid("episode_id").notNull().references(() => episodes.id, { onDelete: "cascade" }),
  title: text("title").notNull().default("Chat"),
  model: text("model").notNull(),
  /** Skill the thread is anchored on (its instructions go in the system prompt), if any */
  skill: text("skill"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** Messages stored in the neutral format, so a thread can switch models mid-way. */
export const chatMessages = pgTable("chat_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").$type<"user" | "assistant">().notNull(),
  parts: jsonb("parts").$type<import("../models/types.ts").Part[]>().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type RunEvent = { t: number; type: "text" | "tool" | "result" | "error" | "info"; text: string };

export type Episode = typeof episodes.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type SkillRun = typeof skillRuns.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
