import { GoogleGenAI } from "@google/genai";

// Initialize Gemini
const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
};

export const generateIslamicWisdom = async (contextTime: string): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "يرجى إضافة مفتاح API لتفعيل المساعد الذكي.";

  try {
    const prompt = `
      أنت مساعد إسلامي ذكي. الوقت الآن هو ${contextTime}.
      اكتب لي دعاءً قصيراً ومؤثراً أو حكمة إسلامية باللغة العربية تناسب هذا الوقت من اليوم.
      اجعل النص جميلاً، مشكولاً إن أمكن، وقصيراً (أقل من 40 كلمة).
      لا تضف أي مقدمات أو تعليقات، فقط النص.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "سبحان الله وبحمده، سبحان الله العظيم.";
  } catch (error) {
    console.error("Gemini generation error:", error);
    return "لا إله إلا الله محمد رسول الله.";
  }
};