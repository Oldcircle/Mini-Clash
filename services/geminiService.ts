
import { GoogleGenAI, Type } from "@google/genai";
import { GameState, Entity, Tower, CardType } from "../types";
import { CARDS } from "../constants";

// Initialize Gemini
// NOTE: In a real production app, you would proxy this request to a backend.
// For this demo, we use the client-side approach with the environment variable.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface StrategicAdvice {
  recommendedCard: string;
  placement: string;
  reasoning: string;
}

export const getTacticalAdvice = async (gameState: GameState): Promise<StrategicAdvice> => {
  try {
    // Simplify state for token efficiency
    const simpleState = {
      myElixir: Math.floor(gameState.elixir),
      myHand: gameState.hand.map(c => CARDS[c].name),
      threats: gameState.units
        .filter(u => u.owner === 'AI')
        .map(u => ({ name: CARDS[u.type].name, x: Math.floor(u.x), y: Math.floor(u.y), isFlying: u.isFlying })),
      myUnits: gameState.units
        .filter(u => u.owner === 'HUMAN')
        .map(u => ({ name: CARDS[u.type].name, x: Math.floor(u.x), y: Math.floor(u.y) })),
      towers: gameState.towers.map(t => ({ owner: t.owner, hp: t.hp, type: t.type }))
    };

    const prompt = `
      You are a Clash Royale pro coach. Analyze this mini-game state (JSON).
      The board is 400x700. Y=0 is Enemy Top, Y=700 is Player Bottom.
      Bridges are at X=100 (Left) and X=300 (Right).
      Important: 'isFlying' units cannot be hit by Knights, Bombers, or Giants. Use Archers, Musketeers, or Minions against them.
      
      Current State: ${JSON.stringify(simpleState)}

      Advise on the best card to play from 'myHand' and where (Left Lane, Right Lane, Defend Center, Bridge).
      Keep reasoning very short and punchy (max 15 words).
      If no cards are good or low elixir, say "Wait".
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedCard: { type: Type.STRING },
            placement: { type: Type.STRING },
            reasoning: { type: Type.STRING },
          }
        }
      }
    });

    const json = JSON.parse(response.text || "{}");
    return json as StrategicAdvice;

  } catch (error) {
    console.error("Gemini advice failed:", error);
    return {
      recommendedCard: "Unknown",
      placement: "Center",
      reasoning: "Connection lost. Trust your instincts!"
    };
  }
};
