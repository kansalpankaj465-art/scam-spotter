export interface User {
  id: string;
  username: string;
  password: string;
}

export interface FraudReport {
  id: string;
  title: string;
  identifier: string;
  fraudType: string;
  description?: string | null;
  trustScore?: number | null;
  upvotes?: number | null;
  downvotes?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  evidenceUrl?: string | null;
  location?: string | null;
  aiClassification?: string | null;
  virusTotalScore?: number | null;
  isVerified?: boolean | null;
  reportedAt?: string | null;
}

export interface FraudVote {
  id: string;
  reportId: string;
  userSession: string;
  voteType: string;
  votedAt?: string | null;
}

export interface InsertFraudReport {
  title: string;
  identifier: string;
  fraudType: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  evidenceUrl?: string;
  location?: string;
}

export interface InsertFraudVote {
  reportId: string;
  userSession: string;
  voteType: 'up' | 'down';
}