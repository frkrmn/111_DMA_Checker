import { GoogleGenerativeAI } from "@google/generative-ai";
import { CryptoItem } from "../types";

export async function getExpertInsight(filteredCoins: CryptoItem[]): Promise<string> {
  try {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("Gemini API Key missing. Please set VITE_GEMINI_API_KEY in .env");
      return "AI Insight unavailable: API Key missing.";
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    // using gemini-1.5-pro for best reasoning capabilities
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

    const coinsStr = filteredCoins
      .slice(0, 10)
      .map(c => `${c.symbol.toUpperCase()} - Yesterday Close: $${c.current_price.toLocaleString()}, Dist: ${c.percentage_distance?.toFixed(2)}%`)
      .join('\n');

    const prompt = `
      You are a Crypto Data Analyst. I have filtered a targeted list of assets using the CryptoCompare API.
      The analysis is based on YESTERDAY'S CLOSE price relative to the 111-day Daily Moving Average (DMA).
      
      Bullish Signals Yesterday (Price > 111-DMA):
      ${coinsStr}
      
      Please provide a professional retrospective market sentiment analysis (max 250 words). 
      Discuss the significance of assets trading in extreme proximity (near 0% distance) to the 111-day DMA and what yesterday's close implies for trend continuation.
      Use a concise, data-driven institutional tone. Mention that data is sourced from CryptoCompare.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error: any) {
    console.error("Gemini Insight Error:", error);
    return `The AI analyst is currently offline. (${error.message || 'Unknown error'})`;
  }
}
