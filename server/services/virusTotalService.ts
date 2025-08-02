export interface VirusTotalResult {
  score: number;
  malicious: boolean;
  engines: number;
  positives: number;
}

export class VirusTotalService {
  private apiKey: string;
  private baseUrl = 'https://www.virustotal.com/vtapi/v2';

  constructor() {
    this.apiKey = process.env.VIRUSTOTAL_API_KEY || process.env.VIRUS_TOTAL_API_KEY || process.env.VT_API_KEY || 'demo_key';
  }

  async checkUrl(url: string): Promise<VirusTotalResult> {
    try {
      // First, submit URL for scanning
      const submitResponse = await fetch(`${this.baseUrl}/url/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          apikey: this.apiKey,
          url: url,
        }),
      });

      if (!submitResponse.ok) {
        throw new Error(`VirusTotal API error: ${submitResponse.status}`);
      }

      const submitData = await submitResponse.json();
      const resource = submitData.resource;

      // Wait a moment then check results
      await new Promise(resolve => setTimeout(resolve, 2000));

      const reportResponse = await fetch(`${this.baseUrl}/url/report?apikey=${this.apiKey}&resource=${resource}`);
      
      if (!reportResponse.ok) {
        throw new Error(`VirusTotal report error: ${reportResponse.status}`);
      }

      const reportData = await reportResponse.json();

      if (reportData.response_code === 1) {
        const positives = reportData.positives || 0;
        const total = reportData.total || 1;
        const score = (positives / total) * 100;

        return {
          score,
          malicious: positives > 0,
          engines: total,
          positives,
        };
      }

      // If no results available, return neutral score
      return {
        score: 0,
        malicious: false,
        engines: 0,
        positives: 0,
      };

    } catch (error) {
      console.error('VirusTotal API error:', error);
      // Return neutral score on error
      return {
        score: 0,
        malicious: false,
        engines: 0,
        positives: 0,
      };
    }
  }

  async checkFile(fileHash: string): Promise<VirusTotalResult> {
    try {
      const response = await fetch(`${this.baseUrl}/file/report?apikey=${this.apiKey}&resource=${fileHash}`);
      
      if (!response.ok) {
        throw new Error(`VirusTotal API error: ${response.status}`);
      }

      const data = await response.json();

      if (data.response_code === 1) {
        const positives = data.positives || 0;
        const total = data.total || 1;
        const score = (positives / total) * 100;

        return {
          score,
          malicious: positives > 0,
          engines: total,
          positives,
        };
      }

      return {
        score: 0,
        malicious: false,
        engines: 0,
        positives: 0,
      };

    } catch (error) {
      console.error('VirusTotal API error:', error);
      return {
        score: 0,
        malicious: false,
        engines: 0,
        positives: 0,
      };
    }
  }
}

export const virusTotalService = new VirusTotalService();
