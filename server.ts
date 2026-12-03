import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in the AI Studio Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleAiError(res: express.Response, error: unknown, fallbackContext: string) {
  console.error(`[AI Route Error - ${fallbackContext}]:`, error);
  const message =
    error instanceof Error ? error.message : 'Unexpected error communicating with Gemini AI.';

  if (message.includes('GEMINI_API_KEY')) {
    return res.status(503).json({ error: message, code: 'MISSING_API_KEY' });
  }
  if (message.includes('403') || message.includes('PERMISSION_DENIED')) {
    return res.status(403).json({
      error: 'Gemini API key permission denied. Check your key in Settings > Secrets.',
      code: 'PERMISSION_DENIED',
    });
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: 'Gemini API rate limit reached. Please wait a moment and try again.',
      code: 'RATE_LIMITED',
    });
  }
  return res.status(500).json({ error: `${fallbackContext}: ${message}` });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. AI Translation Endpoint
  app.post('/api/ai/translate', async (req, res) => {
    try {
      const { text, sourceLanguage, targetLanguage, style = 'neutral' } = req.body ?? {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Please provide text to translate.' });
      }
      if (!targetLanguage || typeof targetLanguage !== 'string') {
        return res.status(400).json({ error: 'Target language is required.' });
      }
      if (text.length > 5000) {
        return res.status(400).json({ error: 'Text exceeds 5,000 character limit for single translations.' });
      }

      const ai = getAiClient();
      const sourceInstruction =
        !sourceLanguage || sourceLanguage === 'Auto-detect'
          ? 'Automatically detect the source language.'
          : `The source language is ${sourceLanguage}.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Translate the following text into ${targetLanguage} using a ${style} register/tone. ${sourceInstruction}\n\nText:\n"""\n${text.trim()}\n"""`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are an expert multilingual translator and linguist. Provide accurate, natural, context-aware translations, up to 3 alternative phrasings, a concise cultural/grammar context note, and a readable pronunciation/romanization guide if the target uses non-Latin script or helpful phonetic cues.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: { type: Type.STRING, description: 'Detected source language name in English.' },
              translatedText: { type: Type.STRING, description: 'Primary translation in target language.' },
              alternatives: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Up to 3 alternative natural translations.',
              },
              contextNote: {
                type: Type.STRING,
                description: 'Brief explanation of register, nuance, or idiomatic context.',
              },
              pronunciationGuide: {
                type: Type.STRING,
                description: 'Phonetic or romanized pronunciation guide for the translated text.',
              },
            },
            required: ['detectedLanguage', 'translatedText', 'alternatives', 'contextNote', 'pronunciationGuide'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      return handleAiError(res, error, 'Translation failed');
    }
  });

  // 2. AI Conversation Practice Endpoint
  app.post('/api/ai/conversation', async (req, res) => {
    try {
      const {
        language,
        difficulty = 'Beginner',
        scenario = 'Everyday conversation',
        explanationLanguage = 'English',
        history = [],
        userMessage = '',
      } = req.body ?? {};

      if (!language || typeof language !== 'string') {
        return res.status(400).json({ error: 'Practice language is required.' });
      }

      const ai = getAiClient();
      const formattedHistory = Array.isArray(history)
        ? history
            .slice(-12)
            .map((m: { role?: string; text?: string }) => `${m.role === 'user' ? 'Learner' : 'Partner'}: ${m.text ?? ''}`)
            .join('\n')
        : '';

      const prompt = userMessage.trim()
        ? `Scenario: ${scenario}\nTarget Language: ${language}\nProficiency Level: ${difficulty}\nExplanation Language: ${explanationLanguage}\n\nConversation so far:\n${formattedHistory}\n\nLearner's latest message: "${userMessage.trim()}"\n\nRespond naturally in ${language} to continue the roleplay, and analyze the learner's latest message for grammar mistakes, explanations in ${explanationLanguage}, a more natural phrasing, and key vocabulary.`
        : `Scenario: ${scenario}\nTarget Language: ${language}\nProficiency Level: ${difficulty}\nExplanation Language: ${explanationLanguage}\n\nStart this conversation roleplay naturally as the conversation partner in ${language} with an inviting opening question suitable for a ${difficulty} learner. Leave correction empty since the learner has not spoken yet.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a patient, encouraging native-level language conversation partner. Keep your reply natural, concise (1-3 sentences), and matched to the requested proficiency level. Always provide translation and coaching feedback in the requested explanation language.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING, description: 'Your natural conversational response in the target language.' },
              replyTranslation: { type: Type.STRING, description: 'Translation of your reply in the explanation language.' },
              correction: {
                type: Type.STRING,
                description: 'Corrected version of the learner message, or empty string if already correct or opening turn.',
              },
              explanation: {
                type: Type.STRING,
                description: 'Simple, friendly explanation of any grammar/usage improvements in the explanation language.',
              },
              naturalSuggestion: {
                type: Type.STRING,
                description: 'A more natural/native way the learner could express their thought in the target language.',
              },
              vocabularyUsed: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3-6 useful vocabulary words or phrases from this turn with brief glosses (e.g. "la cuenta - the bill").',
              },
            },
            required: ['reply', 'replyTranslation', 'correction', 'explanation', 'naturalSuggestion', 'vocabularyUsed'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      return handleAiError(res, error, 'Conversation turn failed');
    }
  });

  // 3. AI Language Tutor Endpoint
  app.post('/api/ai/tutor', async (req, res) => {
    try {
      const {
        targetLanguage = 'Spanish',
        explanationLanguage = 'English',
        mode = 'qa',
        question,
        history = [],
      } = req.body ?? {};

      if (!question || typeof question !== 'string' || !question.trim()) {
        return res.status(400).json({ error: 'Please enter a question or topic for your tutor.' });
      }

      const ai = getAiClient();
      const historyContext = Array.isArray(history)
        ? history
            .slice(-8)
            .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'Student' : 'Tutor'}: ${h.text ?? ''}`)
            .join('\n')
        : '';

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Target Language: ${targetLanguage}\nPreferred Explanation Language: ${explanationLanguage}\nTutor Mode: ${mode}\n\nRecent context:\n${historyContext}\n\nStudent request:\n${question.trim()}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are LinguaBridge AI Tutor, a clear and structured linguistics teacher. Teach ${targetLanguage} while explaining concepts in ${explanationLanguage}. Provide crisp explanations, clear grammar rules, practical examples, and optionally a mini practice exercise for the student to test understanding.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING, description: 'Clear, structured explanation in the explanation language.' },
              keyRule: { type: Type.STRING, description: 'One concise takeaway rule or memory tip.' },
              examples: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    translation: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                  required: ['phrase', 'translation', 'note'],
                },
              },
              practicePrompt: { type: Type.STRING, description: 'A short follow-up exercise prompt for the learner.' },
              practiceHint: { type: Type.STRING, description: 'Hint for the practice prompt.' },
              practiceAnswer: { type: Type.STRING, description: 'Expected model answer for the practice prompt.' },
            },
            required: ['answer', 'keyRule', 'examples', 'practicePrompt', 'practiceHint', 'practiceAnswer'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      return handleAiError(res, error, 'Tutor request failed');
    }
  });

  // 4. Vocabulary Enrichment & Daily Challenge Generator
  app.post('/api/ai/vocabulary', async (req, res) => {
    try {
      const {
        action = 'enrich',
        word,
        language = 'Spanish',
        sourceLanguage = 'English',
        category = 'Everyday Essentials',
        level = 'Beginner',
      } = req.body ?? {};

      const ai = getAiClient();

      if (action === 'daily_challenge') {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Generate 5 useful ${level} vocabulary words in ${language} (explained in ${sourceLanguage}) for the category "${category}".`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction: 'Return practical, high-frequency vocabulary items with accurate pronunciation guides and natural example sentences.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      word: { type: Type.STRING },
                      translation: { type: Type.STRING },
                      partOfSpeech: { type: Type.STRING },
                      pronunciation: { type: Type.STRING },
                      meaning: { type: Type.STRING },
                      exampleSentence: { type: Type.STRING },
                      exampleTranslation: { type: Type.STRING },
                    },
                    required: [
                      'word',
                      'translation',
                      'partOfSpeech',
                      'pronunciation',
                      'meaning',
                      'exampleSentence',
                      'exampleTranslation',
                    ],
                  },
                },
              },
              required: ['items'],
            },
          },
        });
        return res.json(JSON.parse((response.text ?? '{"items":[]}').trim()));
      }

      if (!word || typeof word !== 'string' || !word.trim()) {
        return res.status(400).json({ error: 'Please provide a word or phrase.' });
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Analyze the ${language} word or phrase "${word.trim()}" for a ${sourceLanguage}-speaking learner.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              translation: { type: Type.STRING },
              partOfSpeech: { type: Type.STRING },
              pronunciation: { type: Type.STRING },
              meaning: { type: Type.STRING },
              exampleSentence: { type: Type.STRING },
              exampleTranslation: { type: Type.STRING },
            },
            required: [
              'word',
              'translation',
              'partOfSpeech',
              'pronunciation',
              'meaning',
              'exampleSentence',
              'exampleTranslation',
            ],
          },
        },
      });
      return res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (error) {
      return handleAiError(res, error, 'Vocabulary generation failed');
    }
  });

  // 5. Interactive Quiz Generator
  app.post('/api/ai/quiz', async (req, res) => {
    try {
      const {
        language = 'Spanish',
        nativeLanguage = 'English',
        topic = 'mixed',
        difficulty = 'Beginner',
        count = 5,
      } = req.body ?? {};

      const safeCount = Math.min(Math.max(Number(count) || 5, 3), 10);
      const ai = getAiClient();

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Create a ${safeCount}-question interactive ${difficulty} language quiz for learning ${language} (questions and explanations in ${nativeLanguage}). Focus topic: ${topic}. Include a mix of multiple-choice, fill-in-the-blank, and sentence translation questions when topic is mixed, or focus on the requested topic.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Every multiple-choice question must have exactly 4 distinct options, and correctAnswer must exactly match one option. For fill-in-the-blank and translation questions, options can be an empty array and correctAnswer should be the concise ideal answer.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    type: { type: Type.STRING, description: 'One of: multiple-choice, fill-in-the-blank, translation' },
                    prompt: { type: Type.STRING },
                    context: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctAnswer: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ['id', 'type', 'prompt', 'context', 'options', 'correctAnswer', 'explanation'],
                },
              },
            },
            required: ['title', 'questions'],
          },
        },
      });

      return res.json(JSON.parse((response.text ?? '{"title":"Language Quiz","questions":[]}').trim()));
    } catch (error) {
      return handleAiError(res, error, 'Quiz generation failed');
    }
  });

  // 6. Pronunciation Guide & Honest Transcript Comparison
  app.post('/api/ai/pronunciation', async (req, res) => {
    try {
      const {
        language = 'Spanish',
        text,
        spokenTranscript = '',
        mode = 'analyze',
      } = req.body ?? {};

      const ai = getAiClient();

      if (mode === 'phrases') {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Generate 4 practical pronunciation practice sentences in ${language} ranging from short everyday greetings to moderately challenging phrases.`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                phrases: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      translation: { type: Type.STRING },
                      phonetic: { type: Type.STRING },
                      tip: { type: Type.STRING },
                    },
                    required: ['text', 'translation', 'phonetic', 'tip'],
                  },
                },
              },
              required: ['phrases'],
            },
          },
        });
        return res.json(JSON.parse((response.text ?? '{"phrases":[]}').trim()));
      }

      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Please provide a word or sentence to practice.' });
      }

      const transcriptPart = spokenTranscript.trim()
        ? `\nThe user's browser speech recognizer captured this transcript: "${spokenTranscript.trim()}". Compare it honestly to the target text and note any missing, substituted, or misrecognized words.`
        : '\nNo speech recognition transcript was provided, so provide phonetic guidance and articulation tips only.';

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Provide pronunciation coaching for this ${language} phrase: "${text.trim()}"${transcriptPart}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              phoneticIpa: { type: Type.STRING },
              syllableBreakdown: { type: Type.STRING },
              articulationTips: { type: Type.ARRAY, items: { type: Type.STRING } },
              transcriptFeedback: { type: Type.STRING },
              matchSummary: { type: Type.STRING },
            },
            required: ['phoneticIpa', 'syllableBreakdown', 'articulationTips', 'transcriptFeedback', 'matchSummary'],
          },
        },
      });

      return res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (error) {
      return handleAiError(res, error, 'Pronunciation analysis failed');
    }
  });

  // 7. Document Translation Endpoint
  app.post('/api/ai/translate-document', async (req, res) => {
    try {
      const { text, sourceLanguage = 'Auto-detect', targetLanguage, style = 'neutral' } = req.body ?? {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Document has no readable text to translate.' });
      }
      if (!targetLanguage || typeof targetLanguage !== 'string') {
        return res.status(400).json({ error: 'Target language is required.' });
      }
      if (text.length > 30000) {
        return res.status(400).json({
          error: 'Document text exceeds the 30,000-character limit. Please upload a smaller excerpt.',
        });
      }

      const ai = getAiClient();
      const sourceInstruction =
        sourceLanguage === 'Auto-detect'
          ? 'Auto-detect the source language.'
          : `Source language: ${sourceLanguage}.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Translate the following document text into ${targetLanguage} (${style} tone), preserving paragraph breaks and headings. ${sourceInstruction}\n\nDocument:\n"""\n${text}\n"""`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: { type: Type.STRING },
              translatedText: { type: Type.STRING },
              summary: { type: Type.STRING, description: '1-2 sentence summary of the document in English.' },
              keyTerms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    translation: { type: Type.STRING },
                  },
                  required: ['term', 'translation'],
                },
              },
            },
            required: ['detectedLanguage', 'translatedText', 'summary', 'keyTerms'],
          },
        },
      });

      return res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (error) {
      return handleAiError(res, error, 'Document translation failed');
    }
  });

  // Mount Vite in dev, or serve static dist in production
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LinguaBridge AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
