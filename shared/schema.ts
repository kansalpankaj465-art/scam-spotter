import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const fraudReports = pgTable("fraud_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(), // Title of the fraud report
  identifier: text("identifier").notNull(), // phone/email/url
  fraudType: text("fraud_type").notNull(), // phishing, ponzi, tax, job, romance
  description: text("description"),
  trustScore: real("trust_score").default(50),
  upvotes: integer("upvotes").default(0),
  downvotes: integer("downvotes").default(0),
  latitude: real("latitude"), // Actual GPS coordinates
  longitude: real("longitude"),
  address: text("address"), // Human readable address
  evidenceUrl: text("evidence_url"), // URL to uploaded evidence image
  location: text("location"), // Legacy JSON string for lat/lng (keep for compatibility)
  aiClassification: text("ai_classification"), // AI detected fraud type
  virusTotalScore: real("virus_total_score"), // VirusTotal reputation score
  isVerified: boolean("is_verified").default(false),
  reportedAt: timestamp("reported_at").default(sql`now()`),
});

export const fraudVotes = pgTable("fraud_votes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reportId: varchar("report_id").notNull().references(() => fraudReports.id),
  userSession: text("user_session").notNull(), // simple session identifier
  voteType: text("vote_type").notNull(), // 'up' or 'down'
  votedAt: timestamp("voted_at").default(sql`now()`),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertFraudReportSchema = createInsertSchema(fraudReports).pick({
  title: true,
  identifier: true,
  fraudType: true,
  description: true,
  latitude: true,
  longitude: true,
  address: true,
  evidenceUrl: true,
  location: true,
}).extend({
  title: z.string().min(1, "Title is required"),
  identifier: z.string().min(1, "Identifier is required"),
  fraudType: z.enum(["phishing", "ponzi", "tax", "job", "romance"], {
    required_error: "Please select a fraud type",
  }),
  description: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  address: z.string().optional(),
  evidenceUrl: z.string().optional(),
  location: z.string().optional(),
});

export const insertFraudVoteSchema = createInsertSchema(fraudVotes).pick({
  reportId: true,
  userSession: true,
  voteType: true,
}).extend({
  reportId: z.string().min(1, "Report ID is required"),
  userSession: z.string().min(1, "User session is required"),
  voteType: z.enum(["up", "down"], {
    required_error: "Vote type must be up or down",
  }),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertFraudReport = z.infer<typeof insertFraudReportSchema>;
export type FraudReport = typeof fraudReports.$inferSelect;
export type InsertFraudVote = z.infer<typeof insertFraudVoteSchema>;
export type FraudVote = typeof fraudVotes.$inferSelect;
