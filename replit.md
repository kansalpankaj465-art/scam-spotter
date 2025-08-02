# FraudRadar - Real-Time Scam Detection Platform

## Overview

FraudRadar is a comprehensive fraud detection and reporting system that enables users to report and track various types of scams in real-time. The platform combines community-driven reporting with AI-powered classification and real-time visualization through an interactive map interface. Users can report suspicious activities (phone numbers, emails, URLs), view fraud hotspots on a map, and participate in crowd-sourced verification through voting mechanisms.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Updates**: WebSocket connection for live fraud report updates

### Backend Architecture
- **Runtime**: Node.js with Express.js web framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Real-time Communication**: WebSocket server using the 'ws' library
- **Development Storage**: In-memory storage implementation with interface for easy database migration
- **API Design**: RESTful endpoints with WebSocket for real-time features

### Core Features
- **Fraud Reporting**: Submit reports for phone numbers, emails, or URLs with categorization
- **AI Classification**: Automatic fraud type detection using pattern matching
- **Trust Scoring**: Community-driven scoring system with voting mechanisms
- **Real-time Map**: Google Maps integration showing fraud hotspots with color-coded markers
- **Crowd Verification**: Upvote/downvote system for validating fraud reports

### Data Storage Solutions
- **Database**: PostgreSQL with Neon Database for serverless deployment
- **Schema**: Three main tables - users, fraud_reports, and fraud_votes
- **Migrations**: Drizzle Kit for database schema management
- **Session Management**: Simple session-based authentication using user session identifiers

### Authentication and Authorization
- **Session Management**: Basic session-based approach using unique session identifiers
- **User Model**: Simple username/password authentication system
- **Session Storage**: Session data handled through PostgreSQL with connect-pg-simple

### Key Architectural Decisions
- **Monorepo Structure**: Shared schema and types between client and server
- **Type Safety**: End-to-end TypeScript with Zod validation schemas
- **Real-time Updates**: WebSocket implementation for instant fraud report notifications
- **Progressive Enhancement**: Map functionality with fallback UI when Google Maps fails to load
- **Modular Services**: Separate AI classifier and VirusTotal integration services

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting (@neondatabase/serverless)
- **Drizzle ORM**: Database toolkit with migrations (drizzle-orm, drizzle-kit)

### Maps and Location Services
- **Google Maps API**: Interactive map functionality with marker support
- **Location Services**: Geolocation for fraud report positioning

### Security and Validation Services
- **VirusTotal API**: URL reputation checking and malware detection
- **Zod**: Runtime type validation and schema definition

### UI and Frontend Libraries
- **Radix UI**: Unstyled, accessible component primitives
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library for consistent iconography
- **React Hook Form**: Form state management with validation

### Development and Build Tools
- **Vite**: Fast build tool and development server
- **ESBuild**: JavaScript bundler for production builds
- **TanStack Query**: Server state management and caching
- **Wouter**: Lightweight routing solution

### Real-time Communication
- **WebSocket (ws)**: Native WebSocket implementation for real-time updates
- **Browser Notification API**: Native browser notifications for alerts

### AI and Text Processing
- **Custom AI Classifier**: Pattern-matching based fraud detection system
- **NLP Processing**: Text analysis for automatic fraud categorization