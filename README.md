# FraudRadar - Real-Time Scam Detection Platform

A comprehensive fraud detection and reporting system with both web and mobile applications that enables users to report and track various types of scams in real-time.

## 🚀 Features

- **Real-time Fraud Reporting**: Submit reports for suspicious phone numbers, emails, or URLs
- **Interactive Maps**: View fraud hotspots with color-coded markers
- **AI Classification**: Automatic fraud type detection using pattern matching
- **Community Verification**: Crowd-sourced trust scoring through voting
- **Evidence Upload**: Attach screenshots or photos as evidence
- **Location Services**: GPS-based fraud report positioning
- **Push Notifications**: Real-time alerts for new fraud reports
- **Cross-Platform**: Web application and native mobile apps

## 🏗️ Architecture

### Backend (Node.js + Express)
- **Runtime**: Node.js with Express.js and TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Real-time**: WebSocket server for live updates
- **AI Services**: Custom fraud classification and VirusTotal integration
- **File Upload**: Multer for evidence image handling

### Web Application (React + Vite)
- **Framework**: React with TypeScript and Vite
- **UI Library**: shadcn/ui components with Tailwind CSS
- **State Management**: TanStack Query for server state
- **Maps**: Google Maps integration with custom markers
- **Real-time**: WebSocket client for live updates

### Mobile Application (React Native + Expo)
- **Framework**: Expo SDK 51 with React Native
- **Navigation**: Expo Router for file-based routing
- **Maps**: React Native Maps with custom markers
- **Icons**: Lucide React Native
- **Styling**: Native StyleSheet (no external libraries)

## 🛠️ Tech Stack

### Backend
- Node.js + Express.js + TypeScript
- PostgreSQL + Drizzle ORM
- WebSocket (ws library)
- Multer for file uploads
- Custom AI classifier
- VirusTotal API integration

### Web Frontend
- React + TypeScript + Vite
- shadcn/ui + Tailwind CSS
- TanStack Query
- Google Maps API
- Wouter for routing

### Mobile App
- Expo SDK 51 + React Native
- TypeScript
- Expo Router
- React Native Maps
- Lucide React Native
- Native permissions (Location, Camera, Notifications)

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Google Maps API key (optional)
- VirusTotal API key (optional)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd fraudradar
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
# Copy and configure environment variables
cp .env.example .env
```

4. **Set up the database**
```bash
npm run db:push
```

### Development

#### Start the backend server
```bash
npm run dev
```
The server will run on `http://localhost:4000`

#### Start the web application
The web app is served by the same server in development mode.

#### Start the mobile application
```bash
# Start Expo development server
npm run mobile

# Or run on specific platforms
npm run mobile:ios
npm run mobile:android
```

### Production Build

#### Web Application
```bash
npm run build
npm start
```

#### Mobile Application
```bash
cd mobile
npx expo build
# or use EAS Build
npx eas build
```

## 📱 Mobile App Features

### Core Functionality
- **Fraud Reporting**: Complete form with fraud type selection, contact info, and evidence upload
- **Interactive Map**: Real-time fraud hotspots with color-coded markers
- **Location Services**: Auto-detect user location for reports
- **Evidence Upload**: Camera and photo library integration
- **Push Notifications**: Real-time fraud alerts

### Permissions Required
- **Location**: For positioning fraud reports on the map
- **Camera/Photos**: For uploading evidence images
- **Notifications**: For receiving fraud alerts

### Platform Support
- iOS 13.0+
- Android API 21+
- Expo Go for development testing

## 🗂️ Project Structure

```
fraudradar/
├── server/                 # Backend API server
│   ├── routes.ts          # API routes and WebSocket
│   ├── storage.ts         # Data storage layer
│   └── services/          # AI classifier and external APIs
├── client/                # Web application
│   └── src/
│       ├── components/    # React components
│       ├── pages/         # Application pages
│       └── lib/           # Utilities and API client
├── mobile/                # React Native mobile app
│   ├── app/              # Expo Router pages
│   ├── components/       # Mobile components
│   ├── lib/              # Mobile utilities
│   └── types/            # TypeScript definitions
├── shared/               # Shared types and schemas
└── uploads/              # File upload directory
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```bash
DATABASE_URL=postgresql://user:password@localhost:5432/fraudradar
VIRUSTOTAL_API_KEY=your_virustotal_key
PORT=4000
```

#### Mobile (mobile/.env)
```bash
API_BASE_URL=http://localhost:4000
GOOGLE_MAPS_API_KEY=your_google_maps_key
```

### Database Schema

The application uses three main tables:
- `users`: User authentication
- `fraud_reports`: Fraud report data with location and evidence
- `fraud_votes`: Community voting for trust scores

## 🤝 API Endpoints

### Fraud Reports
- `POST /api/fraud/report` - Submit new fraud report
- `GET /api/fraud/reports` - Get all fraud reports
- `GET /api/fraud/check/:identifier` - Check if identifier is reported
- `GET /api/fraud/stats` - Get fraud statistics

### Voting
- `POST /api/fraud/vote` - Vote on fraud report

### File Upload
- `POST /api/upload/evidence` - Upload evidence image

### WebSocket Events
- `NEW_FRAUD_REPORT` - New fraud report submitted
- `TRUST_SCORE_UPDATE` - Trust score updated via voting

## 🔒 Security Features

- Input validation with Zod schemas
- File upload restrictions (images only, 5MB limit)
- Rate limiting on API endpoints
- Secure session management
- SQL injection prevention with Drizzle ORM

## 🚀 Deployment

### Backend Deployment
- Deploy to any Node.js hosting platform
- Configure PostgreSQL database
- Set up environment variables
- Enable WebSocket support

### Web Application
- Built as static files served by Express
- Can be deployed to CDN for better performance

### Mobile Application
- Use Expo Application Services (EAS) for building
- Deploy to App Store and Google Play
- Configure push notification services

## 📊 Monitoring and Analytics

The application includes:
- Real-time fraud statistics
- Trust score calculations
- Geographic fraud distribution
- Community engagement metrics

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Check the documentation
- Open an issue on GitHub
- Contact the development team

---

**FraudRadar** - Protecting communities through real-time fraud detection and reporting.