# FraudRadar Mobile App

A React Native mobile application built with Expo for real-time fraud detection and reporting.

## Features

- **Real-time Fraud Reporting**: Submit reports for suspicious phone numbers, emails, or URLs
- **Interactive Map**: View fraud hotspots with color-coded markers
- **Location Services**: Auto-detect location for fraud reports
- **Evidence Upload**: Attach photos or screenshots as evidence
- **Community Verification**: View trust scores and voting from other users
- **Push Notifications**: Get alerts about new fraud reports in your area

## Tech Stack

- **Framework**: Expo SDK 51 with React Native
- **Language**: TypeScript
- **Icons**: Lucide React Native
- **Maps**: React Native Maps
- **State Management**: TanStack Query
- **Navigation**: Expo Router
- **Styling**: React Native StyleSheet (no external styling libraries)

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI
- iOS Simulator or Android Emulator (or physical device)

### Installation

1. Navigate to the mobile directory:
```bash
cd mobile
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npx expo start
```

4. Run on your preferred platform:
```bash
# iOS
npx expo start --ios

# Android
npx expo start --android

# Web
npx expo start --web
```

### Configuration

1. **API Endpoint**: Update the `API_BASE_URL` in `lib/api.ts` to point to your backend server.

2. **Maps**: The app uses React Native Maps. For production, you'll need to configure API keys for Google Maps.

3. **Permissions**: The app requests the following permissions:
   - Location (for fraud report positioning)
   - Camera/Photo Library (for evidence upload)
   - Notifications (for fraud alerts)

## Project Structure

```
mobile/
├── app/                    # Expo Router pages
│   ├── _layout.tsx        # Root layout with providers
│   ├── index.tsx          # Home screen with map and reports
│   └── report.tsx         # Fraud reporting form
├── components/            # Reusable components
├── lib/                   # Utilities and API client
├── types/                 # TypeScript type definitions
└── assets/               # Images and static assets
```

## Key Components

### Home Screen (`app/index.tsx`)
- Interactive map showing fraud reports
- Real-time statistics
- Recent reports list
- Floating action button for new reports

### Report Screen (`app/report.tsx`)
- Fraud type selection
- Contact information input
- Location detection
- Evidence upload
- Form validation and submission

### API Client (`lib/api.ts`)
- Centralized API communication
- Error handling
- Development/production URL switching

## Development

### Running the Backend

Make sure the backend server is running on `http://localhost:4000` for development:

```bash
# In the root directory
npm run dev
```

### Building for Production

```bash
# Build for production
npx expo build

# Or use EAS Build (recommended)
npx eas build
```

## Deployment

The mobile app can be deployed using:

1. **Expo Application Services (EAS)**: Recommended for building and distributing
2. **App Store/Google Play**: Standard app store distribution
3. **Expo Go**: For development and testing

## Environment Variables

Create a `.env` file in the mobile directory for environment-specific configuration:

```
API_BASE_URL=https://your-production-api.com
GOOGLE_MAPS_API_KEY=your_google_maps_key
```

## Contributing

1. Follow React Native and Expo best practices
2. Use TypeScript for all new code
3. Test on both iOS and Android platforms
4. Ensure proper error handling and loading states