export interface FraudClassification {
  type: string;
  confidence: number;
  patterns: string[];
}

export class AIClassifier {
  private fraudPatterns = {
    phishing: [
      /verify.*account/i,
      /click.*here.*immediately/i,
      /urgent.*action.*required/i,
      /suspended.*account/i,
      /confirm.*identity/i,
      /security.*alert/i,
      /login.*credentials/i,
      /update.*payment/i,
    ],
    ponzi: [
      /guaranteed.*return/i,
      /investment.*opportunity/i,
      /crypto.*profit/i,
      /make.*money.*fast/i,
      /passive.*income/i,
      /no.*risk.*investment/i,
      /double.*your.*money/i,
      /roi.*\d+%/i,
    ],
    tax: [
      /irs.*refund/i,
      /tax.*return/i,
      /government.*refund/i,
      /claim.*refund/i,
      /stimulus.*payment/i,
      /tax.*rebate/i,
      /refund.*pending/i,
    ],
    job: [
      /work.*from.*home/i,
      /easy.*money/i,
      /no.*experience.*required/i,
      /make.*\$\d+.*week/i,
      /part.*time.*job/i,
      /data.*entry.*job/i,
      /envelope.*stuffing/i,
    ],
    romance: [
      /love.*you/i,
      /soulmate/i,
      /emergency.*money/i,
      /travel.*to.*meet/i,
      /military.*overseas/i,
      /widow/i,
      /inheritance/i,
    ],
  };

  classifyFraud(identifier: string, description?: string): FraudClassification {
    const text = `${identifier} ${description || ''}`.toLowerCase();
    
    let bestMatch = {
      type: 'unknown',
      confidence: 0,
      patterns: [] as string[],
    };

    for (const [fraudType, patterns] of Object.entries(this.fraudPatterns)) {
      const matches = patterns.filter(pattern => pattern.test(text));
      const confidence = (matches.length / patterns.length) * 100;

      if (confidence > bestMatch.confidence) {
        bestMatch = {
          type: fraudType,
          confidence,
          patterns: matches.map(pattern => pattern.source),
        };
      }
    }

    // If confidence is too low, try to detect by identifier type
    if (bestMatch.confidence < 20) {
      if (identifier.includes('@')) {
        bestMatch.type = 'phishing';
        bestMatch.confidence = 30;
      } else if (identifier.startsWith('+') || /^\d+$/.test(identifier)) {
        bestMatch.type = 'ponzi';
        bestMatch.confidence = 25;
      } else if (identifier.includes('http') || identifier.includes('www')) {
        bestMatch.type = 'phishing';
        bestMatch.confidence = 35;
      }
    }

    return bestMatch;
  }

  extractRiskLevel(trustScore: number): 'high' | 'medium' | 'low' {
    if (trustScore >= 80) return 'high';
    if (trustScore >= 50) return 'medium';
    return 'low';
  }
}

export const aiClassifier = new AIClassifier();
