import { GoogleGenAI, Modality } from '@google/genai';
import { blobToBase64 } from './fileService';

// Helper to create a WAV header for raw PCM data
// Assuming 24kHz, 1 channel, 16-bit PCM as per typical Gemini TTS output default
function createWavHeader(pcmLength: number, sampleRate: number = 24000): ArrayBuffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmLength;
  const chunkSize = 36 + dataSize;

  const buffer = new ArrayBuffer(44);
  const view = new DataView(buffer);

  // RIFF identifier
  writeString(view, 0, 'RIFF');
  // RIFF chunk length
  view.setUint32(4, chunkSize, true);
  // WAVE type
  writeString(view, 8, 'WAVE');
  // fmt chunk identifier
  writeString(view, 12, 'fmt ');
  // fmt chunk length
  view.setUint32(16, 16, true);
  // Audio format (1 is PCM)
  view.setUint16(20, 1, true);
  // Number of channels
  view.setUint16(22, numChannels, true);
  // Sample rate
  view.setUint32(24, sampleRate, true);
  // Byte rate
  view.setUint32(28, byteRate, true);
  // Block align
  view.setUint16(32, blockAlign, true);
  // Bits per sample
  view.setUint16(34, bitsPerSample, true);
  // data chunk identifier
  writeString(view, 36, 'data');
  // data chunk length
  view.setUint32(40, dataSize, true);

  return buffer;
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

export const generateTTS = async (
  text: string,
  voiceName: string,
  tonePrompt: string,
  speed: number
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Construct a prompt that guides the style/tone
  // The model is powerful enough to follow tone instructions in the text prompt
  const promptText = `
    Read the following text.
    Tone instruction: ${tonePrompt}.
    Speaking Rate instruction: Speak ${speed > 1 ? 'faster' : speed < 1 ? 'slower' : 'at a normal pace'}.
    
    Text: "${text}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [
        {
          parts: [{ text: promptText }],
        },
      ],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (!parts || parts.length === 0) {
      throw new Error('No audio content generated.');
    }

    const audioPart = parts[0];
    if (!audioPart.inlineData || !audioPart.inlineData.data) {
      throw new Error('Missing inline audio data.');
    }

    // Decode Base64 to Raw PCM
    const base64 = audioPart.inlineData.data;
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Add WAV Header
    const wavHeader = createWavHeader(bytes.length, 24000); // 24kHz is standard for this model
    const wavBuffer = new Uint8Array(wavHeader.byteLength + bytes.byteLength);
    wavBuffer.set(new Uint8Array(wavHeader), 0);
    wavBuffer.set(bytes, wavHeader.byteLength);

    const blob = new Blob([wavBuffer], { type: 'audio/wav' });
    return URL.createObjectURL(blob);

  } catch (error) {
    console.error('TTS Generation Error:', error);
    throw error;
  }
};