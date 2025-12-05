import Groq from 'groq-sdk';
const apiKey = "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";

let groq: Groq | null = null;

if (apiKey) {
  groq = new Groq({
    apiKey: apiKey,
    timeout: 120000,
    maxRetries: 2,
  });
}

export { groq };