
import { GoogleGenAI } from "@google/genai";

// Initialize the client. Ensure process.env.API_KEY is set in your environment.
// In a real deployment, this is handled by the build system or runtime.
const apiKey = process.env.API_KEY || ''; 
const ai = new GoogleGenAI({ apiKey });

const FALLBACK_TIPS = [
    "Stay focused and aim for the high score!",
    "Try different strategies to beat the level.",
    "Collect power-ups to gain an advantage.",
    "Watch out for hidden traps!",
    "Practice makes perfect.",
    "Take a break if you get stuck.",
    "Look for patterns in enemy movements.",
    "Upgrade your gear in the shop.",
    "Combine abilities for maximum effect.",
    "Don't give up!",
    "Explore every corner for secrets.",
    "Timing is everything.",
    "Manage your resources wisely."
];

export const getGameTip = async (gameTitle: string): Promise<string> => {
  // Return a random tip if no API key or to fallback
  if (!apiKey) {
    return FALLBACK_TIPS[Math.floor(Math.random() * FALLBACK_TIPS.length)];
  }

  try {
    const modelId = 'gemini-2.5-flash';
    const prompt = `Provide a short, single-sentence, fun, or helpful pro-tip for playing a game called "${gameTitle}". Make it sound like a loading screen tip. Keep it under 20 words.`;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });

    return response.text || FALLBACK_TIPS[Math.floor(Math.random() * FALLBACK_TIPS.length)];
  } catch (error: any) {
    // Gracefully handle 429 (Quota Exceeded) and other errors to avoid crashing or spamming console
    if (error?.status === 429 || error?.message?.includes('429') || error?.message?.includes('quota')) {
        console.warn("Gemini API Quota Exceeded. Using fallback tip.");
    } else {
        console.error("Error fetching tip:", error);
    }
    return FALLBACK_TIPS[Math.floor(Math.random() * FALLBACK_TIPS.length)];
  }
};

export const getGeneralChat = async (userMessage: string, context: string): Promise<string> => {
     if (!apiKey) return "I am offline. Please configure API Key.";

     try {
        const modelId = 'gemini-2.5-flash';
        const prompt = `System Context: ${context}. User says: ${userMessage}. Reply as a helpful gaming AI assistant named Nexus AI. Keep it brief.`;
        
        const response = await ai.models.generateContent({
            model: modelId,
            contents: prompt
        });
        return response.text || "I didn't catch that.";
     } catch (error: any) {
         if (error?.status === 429 || error?.message?.includes('429') || error?.message?.includes('quota')) {
             return "My cognitive processors are cooling down (Rate Limit). Try again later.";
         }
         return "System error. Rebooting AI...";
     }
}
