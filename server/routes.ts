import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import multer from "multer";
import path from "path";
import { storage } from "./storage";
import { insertFraudReportSchema, insertFraudVoteSchema } from "@shared/schema";
import { aiClassifier } from "./services/aiClassifier";
import { virusTotalService } from "./services/virusTotalService";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Store active WebSocket connections
  const clients = new Set<WebSocket>();

  wss.on('connection', (ws) => {
    console.log('Client connected to WebSocket');
    clients.add(ws);

    ws.on('close', () => {
      console.log('Client disconnected from WebSocket');
      clients.delete(ws);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(ws);
    });
  });

  // Broadcast to all connected clients
  function broadcast(data: any) {
    const message = JSON.stringify(data);
    clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  // Configure multer for image uploads
  const upload = multer({
    dest: 'uploads/evidence/',
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
      // Accept only images
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed'));
      }
    },
  });

  // Upload evidence image
  app.post("/api/upload/evidence", upload.single('evidence'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Generate a URL for the uploaded file
      const fileUrl = `/uploads/evidence/${req.file.filename}`;
      
      res.json({
        url: fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      res.status(500).json({ message: "Upload failed" });
    }
  });

  // Serve uploaded files
  app.use('/uploads', express.static('uploads'));

  // Submit fraud report
  app.post("/api/fraud/report", async (req, res) => {
    try {
      const validation = insertFraudReportSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: validation.error.errors 
        });
      }

      const reportData = validation.data;
      
      // Create the fraud report
      const report = await storage.createFraudReport(reportData);

      // AI Classification
      const classification = aiClassifier.classifyFraud(reportData.identifier, reportData.description);
      
      // VirusTotal check for URLs
      let virusTotalResult = null;
      if (reportData.identifier.includes('http') || reportData.identifier.includes('www') || reportData.identifier.includes('.com')) {
        virusTotalResult = await virusTotalService.checkUrl(reportData.identifier);
      }

      // Update report with AI analysis
      const updatedReport = await storage.updateFraudReport(report.id, {
        aiClassification: classification.type,
        virusTotalScore: virusTotalResult?.score || null,
        trustScore: Math.max(50, classification.confidence),
      });

      // Broadcast new report to all connected clients
      broadcast({
        type: 'NEW_FRAUD_REPORT',
        data: updatedReport,
      });

      res.json(updatedReport);
    } catch (error) {
      console.error('Error creating fraud report:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get all fraud reports
  app.get("/api/fraud/reports", async (req, res) => {
    try {
      const reports = await storage.getFraudReports();
      res.json(reports);
    } catch (error) {
      console.error('Error fetching fraud reports:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Submit vote for fraud report
  app.post("/api/fraud/vote", async (req, res) => {
    try {
      const validation = insertFraudVoteSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: validation.error.errors 
        });
      }

      const voteData = validation.data;

      // Check if user already voted
      const existingVote = await storage.getUserVote(voteData.reportId, voteData.userSession);
      if (existingVote) {
        return res.status(400).json({ message: "User has already voted on this report" });
      }

      // Create the vote
      const vote = await storage.createFraudVote(voteData);
      
      // Get updated report with new trust score
      const updatedReport = await storage.getFraudReport(voteData.reportId);

      // Broadcast trust score update
      broadcast({
        type: 'TRUST_SCORE_UPDATE',
        data: {
          reportId: voteData.reportId,
          trustScore: updatedReport?.trustScore,
          upvotes: updatedReport?.upvotes,
          downvotes: updatedReport?.downvotes,
        },
      });

      res.json({ vote, updatedReport });
    } catch (error) {
      console.error('Error creating vote:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Check if identifier is reported as fraud
  app.get("/api/fraud/check/:identifier", async (req, res) => {
    try {
      const { identifier } = req.params;
      const reports = await storage.checkFraudByIdentifier(identifier);
      
      if (reports.length > 0) {
        const highestTrustReport = reports.reduce((prev, current) => 
          (prev.trustScore || 0) > (current.trustScore || 0) ? prev : current
        );

        const riskLevel = aiClassifier.extractRiskLevel(highestTrustReport.trustScore || 0);

        res.json({
          isReported: true,
          reports,
          highestTrustScore: highestTrustReport.trustScore,
          riskLevel,
          alertMessage: `⚠️ ${reports.length} user(s) reported this ${
            identifier.includes('@') ? 'email' : 
            identifier.includes('http') ? 'link' : 'number'
          } as ${highestTrustReport.fraudType} (${Math.round(highestTrustReport.trustScore || 0)}% trust)`,
        });
      } else {
        res.json({
          isReported: false,
          reports: [],
          highestTrustScore: 0,
          riskLevel: 'low',
          alertMessage: null,
        });
      }
    } catch (error) {
      console.error('Error checking fraud identifier:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get fraud statistics
  app.get("/api/fraud/stats", async (req, res) => {
    try {
      const stats = await storage.getFraudStats();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching fraud stats:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  return httpServer;
}
