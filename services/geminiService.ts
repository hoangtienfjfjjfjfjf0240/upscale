import { GoogleGenAI, Type } from '@google/genai';
import { blobToBase64 } from './fileService';

export const transcribeAudio = async (audioFile: Blob): Promise<{ original_language: string; transcript: string }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Audio = await blobToBase64(audioFile);

  // Use Gemini 2.5 Flash for fast and accurate multimodal processing
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: 'audio/mp3', // Generalized mimeType, API is tolerant
              data: base64Audio,
            },
          },
          {
            text: `
            Listen to this audio file. 
            1. Identify the primary language spoken.
            2. Transcribe the spoken content verbatim.
            
            Output JSON: { "original_language": "code (e.g. en, fr)", "transcript": "..." }
            `,
          },
        ],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          original_language: { type: Type.STRING },
          transcript: { type: Type.STRING },
        },
        required: ['original_language', 'transcript'],
      },
    },
  });

  const text = response.text;
  if (!text) throw new Error("No transcription response");
  return JSON.parse(text);
};

export const translateText = async (
  text: string,
  targetLanguages: string[],
  targetDuration: number
): Promise<Record<string, string>> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Calculate a safe word limit based on typical speaking rate (approx 2.5 words per second)
  // We aim for slightly less (2.2) to ensure it fits comfortably.
  const maxWords = Math.max(5, Math.floor(targetDuration * 2.2));

  // Gemini 3 Pro Prompt Engineering for "Smart Dubbing"
  // UPDATED: STRICT Time Constraints.
  const prompt = `
    You are a professional Video Dubbing Scripter & Editor.
    
    **INPUT**:
    Original Transcript: "${text}"
    Target Languages: ${targetLanguages.join(', ')}
    Target Video Duration: ${targetDuration.toFixed(1)} seconds.
    
    **CRITICAL TASK**: 
    Translate the transcript for a video dub. The output MUST fit strictly within the ${targetDuration.toFixed(1)} second limit.
    
    **CONSTRAINTS**:
    1. **MAXIMUM LENGTH**: The translation for EACH language MUST NOT exceed approx ${maxWords} words.
    2. **CUT CONTENT**: If the translation is naturally longer, you MUST CUT details, remove filler words, or summarize the sentence. 
       - It is acceptable to lose minor details to fit the time.
       - The audio MUST NOT be longer than ${targetDuration}s.
    3. **SPEED**: Adapt the phrasing so it can be spoken at a normal pace within the time limit.
    
    **Example of Editing**:
    Original (10s): "The quick brown fox jumps over the lazy dog because he is very energetic today."
    French (Target): "Le renard saute sur le chien." (Shortened to fit)
    
    **OUTPUT**:
    Return a JSON object where keys are the language codes and values are the optimized, SHORTENED dubbing scripts.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      // High thinking budget to allow the model to "count syllables" and refine length
      thinkingConfig: {
        thinkingBudget: 32768, 
      },
    },
  });

  const resultText = response.text;
  if (!resultText) throw new Error("No translation response");
  return JSON.parse(resultText);
};