import { type User, type InsertUser, type FraudReport, type InsertFraudReport, type FraudVote, type InsertFraudVote } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Fraud Reports
  createFraudReport(report: InsertFraudReport): Promise<FraudReport>;
  getFraudReports(): Promise<FraudReport[]>;
  getFraudReport(id: string): Promise<FraudReport | undefined>;
  updateFraudReport(id: string, updates: Partial<FraudReport>): Promise<FraudReport | undefined>;
  checkFraudByIdentifier(identifier: string): Promise<FraudReport[]>;
  
  // Voting
  createFraudVote(vote: InsertFraudVote): Promise<FraudVote>;
  getFraudVotes(reportId: string): Promise<FraudVote[]>;
  getUserVote(reportId: string, userSession: string): Promise<FraudVote | undefined>;
  
  // Statistics
  getFraudStats(): Promise<{
    totalReports: number;
    todayReports: number;
    blockedScams: number;
    fraudTypeCounts: Record<string, number>;
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private fraudReports: Map<string, FraudReport>;
  private fraudVotes: Map<string, FraudVote>;
  private startOfDay: Date;

  constructor() {
    this.users = new Map();
    this.fraudReports = new Map();
    this.fraudVotes = new Map();
    this.startOfDay = new Date();
    this.startOfDay.setHours(0, 0, 0, 0);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createFraudReport(insertReport: InsertFraudReport): Promise<FraudReport> {
    const id = randomUUID();
    const report: FraudReport = {
      ...insertReport,
      id,
      title: insertReport.title,
      description: insertReport.description || null,
      latitude: insertReport.latitude || null,
      longitude: insertReport.longitude || null,
      address: insertReport.address || null,
      evidenceUrl: insertReport.evidenceUrl || null,
      location: insertReport.location || null,
      trustScore: 50,
      upvotes: 0,
      downvotes: 0,
      aiClassification: null,
      virusTotalScore: null,
      isVerified: false,
      reportedAt: new Date(),
    };
    this.fraudReports.set(id, report);
    return report;
  }

  async getFraudReports(): Promise<FraudReport[]> {
    return Array.from(this.fraudReports.values()).sort((a, b) => 
      new Date(b.reportedAt!).getTime() - new Date(a.reportedAt!).getTime()
    );
  }

  async getFraudReport(id: string): Promise<FraudReport | undefined> {
    return this.fraudReports.get(id);
  }

  async updateFraudReport(id: string, updates: Partial<FraudReport>): Promise<FraudReport | undefined> {
    const report = this.fraudReports.get(id);
    if (!report) return undefined;
    
    const updatedReport = { ...report, ...updates };
    this.fraudReports.set(id, updatedReport);
    return updatedReport;
  }

  async checkFraudByIdentifier(identifier: string): Promise<FraudReport[]> {
    return Array.from(this.fraudReports.values()).filter(
      report => report.identifier.toLowerCase().includes(identifier.toLowerCase())
    );
  }

  async createFraudVote(insertVote: InsertFraudVote): Promise<FraudVote> {
    const id = randomUUID();
    const vote: FraudVote = {
      ...insertVote,
      id,
      votedAt: new Date(),
    };
    this.fraudVotes.set(id, vote);
    
    // Update report trust score
    await this.recalculateTrustScore(insertVote.reportId);
    
    return vote;
  }

  async getFraudVotes(reportId: string): Promise<FraudVote[]> {
    return Array.from(this.fraudVotes.values()).filter(vote => vote.reportId === reportId);
  }

  async getUserVote(reportId: string, userSession: string): Promise<FraudVote | undefined> {
    return Array.from(this.fraudVotes.values()).find(
      vote => vote.reportId === reportId && vote.userSession === userSession
    );
  }

  private async recalculateTrustScore(reportId: string): Promise<void> {
    const votes = await this.getFraudVotes(reportId);
    const upvotes = votes.filter(vote => vote.voteType === 'up').length;
    const downvotes = votes.filter(vote => vote.voteType === 'down').length;
    const totalVotes = upvotes + downvotes;
    
    const trustScore = totalVotes > 0 ? (upvotes / totalVotes) * 100 : 50;
    
    await this.updateFraudReport(reportId, { 
      upvotes, 
      downvotes, 
      trustScore 
    });
  }

  async getFraudStats(): Promise<{
    totalReports: number;
    todayReports: number;
    blockedScams: number;
    fraudTypeCounts: Record<string, number>;
  }> {
    const reports = Array.from(this.fraudReports.values());
    const todayReports = reports.filter(report => 
      new Date(report.reportedAt!) >= this.startOfDay
    ).length;
    
    const fraudTypeCounts: Record<string, number> = {};
    reports.forEach(report => {
      fraudTypeCounts[report.fraudType] = (fraudTypeCounts[report.fraudType] || 0) + 1;
    });

    return {
      totalReports: reports.length,
      todayReports,
      blockedScams: reports.filter(report => (report.trustScore || 0) > 70).length,
      fraudTypeCounts,
    };
  }
}

export const storage = new MemStorage();
