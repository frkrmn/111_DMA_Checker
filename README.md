# QuantRetro DMA-111 Analyst Pro

A professional-grade crypto market analysis engine that retro-analyzes daily price action relative to the 111-day Daily Moving Average (DMA). Enhanced with parallel processing and institutional-grade AI market sentiment analysis via Google Gemini Pro.

![Dashboard Preview](https://via.placeholder.com/1200x600.png?text=QuantRetro+Dashboard+Preview)

## ⚡ System Architecture

- **Engine Core**: React 18 + Vite (High-performance build)
- **Styling**: TailwindCSS (Utility-first, Glassmorphism Design System)
- **Data Layer**: CryptoCompare API (Parallelized Batch Processing)
- **Intelligence**: Google Gemini AI (1.5 Pro) for market sentiment analysis
- **Design Philosophy**: Institutional Dark Mode / Glassmorphism

## 🚀 Key Features

*   **Algorithm**: Calculates the 111-DMA baseline using 115 days of historical data per asset.
*   **Parallel Execution**: Optimized batch processing allowing for rapid analysis of Top 100+ assets.
*   **AI Integration**: Automatically sends bullish/bearish signals to Gemini Pro for a retrospective summary.
*   **Proximity Sorting**: sort assets by distance to the DMA to find perfect retest candidates.
*   **Visual Logs**: Real-time engine runtime stream for transparency.

## 🛠️ Local Setup Guide

Follow these steps to deploy the workstation locally.

### Prerequisites
*   Node.js (v18+)
*   NPM or PNPM

### Installation

1.  **Clone / Navigate to directory**
    ```bash
    cd 111_DMA_Checker
    ```

2.  **Install Application Dependencies**
    ```bash
    npm install
    ```

3.  **Environment Configuration**
    Create a `.env` file in the root directory (already created) and add your Gemini API Key:
    ```env
    VITE_GEMINI_API_KEY=your_actual_api_key_here
    ```
    *Note: You can get a key from [Google AI Studio](https://aistudio.google.com/).*

4.  **Ignite Engine**
    ```bash
    npm run dev
    ```

## 🖥️ Usage

1.  **Sync Manifest**: Click "SYNC TOP 100" to fetch the latest top 100 assets by market cap.
2.  **Execute Analysis**: Click the Play button to start the 111-DMA analysis.
3.  **Review Matrix**: Assets are sorted by proximity to the 111-DMA.
    *   Green (▲): Price is above the DMA (Bullish hold).
    *   Red (▼): Price is below the DMA (Bearish/Reclaim needed).
4.  **AI Insight**: If bullish setups are found, the AI Agent will generate a brief strategy report.

## 🏗️ Build

To create a production build:
```bash
npm run build
```

---
**QuantRetro Inc.** | *Institutional Grade Analytics*
