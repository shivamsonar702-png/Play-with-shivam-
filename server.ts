import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Dedicated audio client configured with v1beta for Gemini 3.8 TTS
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
const ALLOWED_LANGUAGES = new Set(['en-US', 'en-IN', 'hi-IN']);

interface CachedAudio {
  wavBuffer: Buffer;
  mimeType: string;
}

// Bounded in-memory cache so repeated poem lines and phonics words play instantly
const ttsCache = new Map<string, CachedAudio>();
const MAX_CACHE_ENTRIES = 90;

function getCacheKey(text: string, voice: string, language: string, style: string): string {
  return `${voice}|${language}|${style}|${text}`;
}

async function synthesizeWithRetry(
  text: string,
  voice: string,
  language: string,
  style: string,
  retries = 1
): Promise<CachedAudio> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language,
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        throw new Error('No audio data returned from speech service.');
      }

      const wavBuffer = Buffer.from(audio.data, 'base64');
      return {
        wavBuffer,
        mimeType: audio.mime_type || 'audio/wav',
      };
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/tts', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Text is required for speech playback.' });
      return;
    }
    if (rawText.length > 500) {
      res.status(400).json({ error: 'Text must be 500 characters or fewer.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Real voice narration is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Kore';
    const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

    const requestedLang = typeof req.body?.language === 'string' ? req.body.language : 'en-US';
    const language = ALLOWED_LANGUAGES.has(requestedLang) ? requestedLang : 'en-US';

    const slow = Boolean(req.body?.slow);
    const kind = typeof req.body?.kind === 'string' ? req.body.kind : 'poem';

    const style =
      kind === 'word'
        ? slow
          ? 'Warm, gentle preschool teacher pronouncing a single word slowly and very clearly for a young child'
          : 'Warm, cheerful human teacher pronouncing a word naturally and clearly for a child'
        : slow
          ? 'Warm, loving human storyteller reading a children poem slowly, softly, and expressively like a real bedtime story, with natural pauses and smiles in the voice'
          : 'Warm, expressive human storyteller reading a children poem joyfully and naturally with gentle rhythm and real human warmth';

    const cacheKey = getCacheKey(rawText, voice, language, style);
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', cached.mimeType);
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.send(cached.wavBuffer);
      return;
    }

    try {
      const result = await synthesizeWithRetry(rawText, voice, language, style, 1);

      if (ttsCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, result);

      res.setHeader('Content-Type', result.mimeType);
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.send(result.wavBuffer);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to generate voice audio right now.';
      console.error('TTS generation error:', message);
      res.status(502).json({
        error: 'Could not reach natural voice narration right now. Please try again in a moment.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Play with Shivam server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
