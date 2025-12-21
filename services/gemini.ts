
import { GoogleGenAI } from "@google/genai";
import { CryptoItem } from "../types";

export async function getExpertInsight(filteredCoins: CryptoItem[]): Promise<string> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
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

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 4000 }
      }
    });

    return response.text || "Retrospective insight unavailable.";
  } catch (error) {
    console.error("Gemini Insight Error:", error);
    return "The AI analyst is currently offline.";
  }
}
