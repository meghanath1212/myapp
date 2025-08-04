import { GoogleGenAI } from "@google/genai";
import type { ApiResponse, GroundingSource, StockRecommendation } from '../types';

if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Using a placeholder. Please provide a valid API key for the application to work.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "YOUR_API_KEY_HERE" });

/**
 * Extracts a JSON object from a string, which might be wrapped in markdown backticks.
 * @param text The string to parse.
 * @returns The cleaned JSON string.
 */
const extractJson = (text: string): string => {
    const match = text.match(/```json\n([\s\S]*?)\n```/);
    if (match && match[1]) {
        return match[1];
    }
    // Also handle cases where the AI might just return the JSON without the backticks
    if (text.trim().startsWith("{") || text.trim().startsWith("[")) {
      return text.trim();
    }
    return text;
};

export const fetchStockDetails = async (symbol: string): Promise<{ companyName: string, currentPrice: string }> => {
    try {
        const prompt = `
            Using your Google Search tool, find the full company name and the absolute latest real-time 'Last Traded Price' (LTP) for the stock symbol: "${symbol}" on the Indian National Stock Exchange (NSE).
            The symbol might be provided in lowercase, please treat it as a valid NSE ticker.
            Return ONLY a valid JSON object with two keys: "companyName" and "currentPrice".
            The price must be a string containing only numbers and a decimal point.
            For example, for TATASTEEL: { "companyName": "Tata Steel Ltd", "currentPrice": "175.40" }
            Do not include any other text, markdown, or characters outside of this single JSON object.
        `;
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                tools: [{googleSearch: {}}],
                temperature: 0,
                // REMOVED: responseMimeType: "application/json" as this conflicts with the googleSearch tool.
            },
        });
        
        const jsonText = extractJson(response.text);
        const data = JSON.parse(jsonText);

        if (!data.companyName || !data.currentPrice) {
            throw new Error(`Invalid JSON structure received for ${symbol}.`);
        }
        // Sanitize price
        data.currentPrice = String(data.currentPrice).replace(/[^0-9.]/g, '');
        if (isNaN(parseFloat(data.currentPrice)) || !data.currentPrice) {
            throw new Error(`Invalid price format received for ${symbol}.`);
        }
        return data;
    } catch (error) {
        console.error(`Error fetching details for ${symbol}:`, error);
        throw new Error(`Could not retrieve details for ${symbol}. Please check the symbol and try again.`);
    }
}


export const fetchCurrentPriceForSymbol = async (symbol: string): Promise<string> => {
    try {
        const prompt = `
            Using your Google Search tool, find the absolute latest real-time 'Last Traded Price' (LTP) for the stock symbol: "${symbol}" on the Indian National Stock Exchange (NSE).
            Return ONLY the numerical price as a string, for example: "4512.35". Do not include currency symbols, text, or any other characters.
        `;
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                tools: [{googleSearch: {}}],
                temperature: 0,
            },
        });
        const price = response.text.trim().replace(/[^0-9.]/g, ''); // Sanitize to ensure only price is returned
        if (!price || isNaN(parseFloat(price))) {
            throw new Error(`Could not fetch a valid price for ${symbol}`);
        }
        return price;
    } catch (error) {
        console.error(`Error fetching price for ${symbol}:`, error);
        throw new Error(`Could not retrieve the current price for ${symbol}.`);
    }
}

export const fetchStockRecommendations = async (): Promise<ApiResponse> => {
  try {
    const prompt = `
      Act as a specialist stock market analyst for the Indian Stock Market (NSE), focusing on high-momentum and cost-effective opportunities. Use the provided Google Search tool for REAL-TIME market data. Your primary goal is to find well-performing stocks that are often overlooked.

      **CRITICAL INSTRUCTIONS:**
      1.  **Stock Selection Criteria:**
          - **Performance:** Identify stocks with strong technical momentum, high relative volume, or recent positive news/fundamental triggers. Look for breakout potential.
          - **Price Range:** All recommended stocks MUST have a current trading price between ₹100 and ₹10,000 INR. This is a non-negotiable filter.
          - **Diversity:** Actively avoid suggesting only common NIFTY 50 blue-chip stocks (like TCS, INFY, HDFC BANK, RELIANCE). Prioritize discovering promising mid-cap or other well-performing stocks within the specified price range.
      2.  **Price Accuracy:** For each stock, find its most recent 'Last Traded Price' (LTP). The 'entryPrice' you suggest MUST be based on this very recent price.
      3.  **Mandatory JSON Output:** Your entire response MUST be a single, valid JSON object. Do not include any text, markdown, or commentary outside of the JSON structure.

      The JSON object must have three top-level keys: "marketSentiment", "strategyAnalysis", and "recommendations".
      - "marketSentiment": A brief, one-sentence overview of the current Indian stock market sentiment (e.g., "Market sentiment is cautiously optimistic...").
      - "strategyAnalysis": A concise, one-sentence strategic advice for today, reflecting the focus on high-momentum stocks. (e.g., "Focus on mid-cap stocks showing volume breakouts for intraday, while considering fundamentally strong performers for BTST.").
      - "recommendations": An array containing exactly 5 stock recommendations.
        - Exactly 3 recommendations must be for "Intraday" trading.
        - Exactly 2 recommendations must be for "BTST" (Buy Today, Sell Tomorrow) trading.

      Each recommendation object in the array must contain the following keys:
      - "symbol": The stock ticker symbol (e.g., "POLYCAB").
      - "companyName": The full name of the company (e.g., "Polycab India Ltd").
      - "type": The string "Intraday" or "BTST".
      - "rationale": A concise analysis explaining the reason for the recommendation, focusing on the momentum or breakout signal.
      - "entryPrice": A suggested entry price or range for the stock in INR, close to the current LTP.
      - "targetPrice": The target price for the trade in INR.
      - "stopLoss": The suggested stop-loss price for the trade in INR.
      - "priceAsOf": A string indicating the latest price you found and when it was reported (e.g., "₹7250.55 as of pre-market data"). This is MANDATORY.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{googleSearch: {}}],
        temperature: 0.2,
      },
    });

    const rawText = response.text.trim();
    const jsonText = extractJson(rawText);
    const parsedData = JSON.parse(jsonText) as Omit<ApiResponse, 'sources'>;

    // --- Validation ---
    if (!parsedData.marketSentiment || !Array.isArray(parsedData.recommendations) || !parsedData.strategyAnalysis) {
        throw new Error("Invalid data structure: missing 'marketSentiment', 'strategyAnalysis', or 'recommendations'.");
    }

    if (parsedData.recommendations.length > 0) {
      for(const rec of parsedData.recommendations as StockRecommendation[]) {
        if (!rec.symbol || !rec.companyName || !rec.type || !rec.rationale || !rec.entryPrice || !rec.stopLoss || !rec.priceAsOf) {
          console.error("Invalid recommendation object received:", rec);
          throw new Error("AI model returned a recommendation with missing fields. Please try refreshing.");
        }
        // Ensure price fields are string representations of numbers
        rec.entryPrice = String(rec.entryPrice).replace(/[^0-9.]/g, '');
        rec.targetPrice = String(rec.targetPrice).replace(/[^0-9.]/g, '');
        rec.stopLoss = String(rec.stopLoss).replace(/[^0-9.]/g, '');
      }
    }
    // --- End Validation ---

    const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
    const sources: GroundingSource[] = [];
    if (groundingMetadata?.groundingChunks) {
        for (const chunk of groundingMetadata.groundingChunks) {
            if (chunk.web && chunk.web.uri) {
                sources.push({
                    title: chunk.web.title || "Untitled Source",
                    uri: chunk.web.uri,
                });
            }
        }
    }
    
    const uniqueSources = Array.from(new Map(sources.map(item => [item.uri, item])).values());
    
    return { ...parsedData, sources: uniqueSources };

  } catch (error) {
    console.error("Error fetching or parsing stock recommendations:", error);
    if (error instanceof SyntaxError) {
         throw new Error("The AI model returned an invalid response. Please try refreshing.");
    }
    throw error instanceof Error ? error : new Error("The AI model could not generate recommendations at this time. Please try again later.");
  }
};