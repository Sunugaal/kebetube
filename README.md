# Kebetube 🇸🇳

The mobile-first web app for Senegalese trending videos, with context.

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Data**: Local JSON mock data

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run the development server**:
   ```bash
   npm run dev
   ```

3. **Open the app**:
   Navigate to [http://localhost:3000](http://localhost:3000).

## Project Structure

- `src/app`: App Router pages and layouts.
  - `/`: Landing page (Marketing).
  - `/app`: Main app feed (Home).
  - `/app/video/[id]`: Video detail with context.
  - `/app/collections`: Curated collections.
- `src/components`: Reusable UI components (`VideoCard`, `BottomNav`, etc.).
- `src/data`: Mock JSON data for videos and collections.
- `src/types`: TypeScript interfaces.

## Features

- **Mobile-First Design**: Optimized for small screens with sticky navigation.
- **Cultural Context**: "Context badges" and explanation cards for every video.
- **Reactions**: Mocked social media reactions to simulate the local "Twittos" vibe.
- **Collections**: Grouped content for discovery.

## Screenshots

The UI is built to match the provided "Stitch" mockups, focusing on a clean, minimal, red/white aesthetic.
