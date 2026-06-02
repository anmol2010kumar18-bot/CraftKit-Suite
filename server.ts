/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const port = 3000;
const app = express();
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ limit: '30mb', extended: true }));

// Initialize server-side Gemini client with recommended telemetry agent
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper to perform Gemini API call with adaptive retry (exponential backoff) and model fallback
async function generateContentWithRetry(params: { model: string; contents: any; config?: any }) {
  // Prioritize stable low-latency / high-availability models on fallback
  const models = Array.from(new Set([params.model, 'gemini-3.1-flash-lite', 'gemini-flash-latest']));
  let lastError: any = null;

  for (const model of models) {
    let attempts = 2; // Keep attempts low to prevent timeouts
    let delay = 500;  // small starting delay
    while (attempts > 0) {
      try {
        console.log(`[Gemini] Querying model "${model}" (Attempts left: ${attempts})...`);
        const response = await ai.models.generateContent({
          ...params,
          model,
        });
        if (response && response.text) {
          console.log(`[Gemini] Successfully retrieved response from model "${model}".`);
          return response;
        }
      } catch (err: any) {
        lastError = err;
        const errMsg = String(err.message || err.status || '');
        const isUnavailable = errMsg.includes('503') || errMsg.includes('UNAVAILABLE') || errMsg.includes('high demand') || errMsg.includes('overloaded');
        
        console.warn(`[Gemini] Model "${model}" failed. Error: ${errMsg}`);
        
        // If the model is returning 503/UNAVAILABLE, do not waste time retrying it. Fallback immediately to the next model!
        if (isUnavailable) {
          console.log(`[Gemini] Model "${model}" is temporarily congested. Switching to next fallback model immediately.`);
          break;
        }

        attempts--;
        if (attempts > 0) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay *= 1.5;
        }
      }
    }
  }

  throw lastError || new Error('All model attempts failed');
}

// Gemini Endpoint 1: Elevate resume bullet points using the professional STAR methodology
app.post('/api/improve-bullet', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Source description is required' });
    }

    const systemPrompt = `You are a premium, certified resume reviewer for university graduates and entry-level career practitioners.
Review the following description and re-write it into a single, high-impact resume bullet point.
Apply the STAR methodology (Situation, Task, Action, Result) to combine tasks with quantifiable business/academic metrics or technology impacts.
Rules:
- Be clear and completely professional.
- Start with a strong action verb (e.g., 'Engineered', 'Orchestrated', 'Optimized', 'Synthesized').
- Ensure there are NO Markdown tags (do NOT surround in bold as **bold** or asterisks *).
- Return strictly only the polished statement itself without wrapper text or conversational remarks.
- Keep the length to 1-2 standard lines max.`;

    const response = await generateContentWithRetry({
      model: 'gemini-3.5-flash',
      contents: [
        { text: systemPrompt },
        { text: `Raw bullet draft to elevate: "${text}"` }
      ]
    });

    res.json({ improvedText: response.text?.trim() });
  } catch (err: any) {
    console.error('Gemini improve-bullet router error:', err);
    res.status(500).json({ error: err.message || 'Services are busy. Please try manually drafting your description.' });
  }
});

// Gemini Endpoint 2: Generate stunning professional summaries for Freshers based on fields of study and keywords
app.post('/api/generate-summary', async (req, res) => {
  try {
    const { title, text } = req.body;
    
    const systemPrompt = `You are a senior hiring advisor helping computer science, business, and creative design college freshers stand out.
Draft an elegant, highly compelling 2-3 sentence resume professional summary for an entry-level applicant targeting the role of: "${title || 'Fresher Career Associate'}".
Incorporate these optional skills or experiences: "${text || ''}".
Focus heavily on enthusiasm, rapid conceptual acquisition, academic project highlights, and commitment to delivering team values.
Rules:
- Strictly third-person voice (Do NOT use 'I' or 'my').
- Return the summary content alone directly.
- Avoid flowery buzzwords like 'highly passion-driven wizard'; stick to elegant, professional terminology.
- Absolutely NO bold characters or markdown tags of any kind.`;

    const response = await generateContentWithRetry({
      model: 'gemini-3.5-flash',
      contents: systemPrompt
    });

    res.json({ improvedText: response.text?.trim() });
  } catch (err: any) {
    console.error('Gemini generate-summary router error:', err);
    res.status(500).json({ error: err.message || 'Summary service timeout. Check your network configuration.' });
  }
});

// Gemini Endpoint 3: Translate PDF layout & contents while preserving original professional styling
app.post('/api/translate-pdf', async (req, res) => {
  try {
    const { pdfBytesBase64, targetLanguage } = req.body;
    if (!pdfBytesBase64) {
      return res.status(400).json({ error: 'Source PDF file content is required' });
    }
    if (!targetLanguage) {
      return res.status(400).json({ error: 'Target language is required' });
    }

    console.log(`Starting Gemini PDF translation to: ${targetLanguage}, incoming base64 length: ${pdfBytesBase64.length}`);

    const systemPrompt = `You are an elite, multi-lingual document localization engineer.
Translate the attached PDF document into: "${targetLanguage}".
Extract all headers, names, contact slots, job roles, date scopes, descriptions, list items, and certifications. Present them in translated form while strictly retaining the visual hierarchy of the original record.
To preserve layout and format, reconstruct the document as a clean, single-page or multi-page A4 sheet design styled entirely in HTML with Tailwind CSS. Follow these constraints:
- Load Tailwind script tags: <script src="https://cdn.tailwindcss.com"></script>
- Ensure the font stack is highly readable (such as custom Inter/serif stacks).
- Map any sidebar columns, top bars, tables, or grid structures to equivalent grid/flex classes in Tailwind.
- Apply high-contrast colors (such as deep slates, dark charcoal gray for body, rich indigos or emeralds for accents).
- Render all bullet points, dates, and names cleanly.
- Ensure the root container of the HTML fits perfectly inside standard printable boundaries (A4, 210mm x 297mm proportions, styled with padding).
- Output STRICTLY valid HTML wrapped inside standard \`\`\`html and \`\`\` blocks. No introduction, conversational remarks, or outside markup. Include proper text matching of dates and contact abbreviations.`;

    const response = await generateContentWithRetry({
      model: 'gemini-3.5-flash',
      contents: [
        {
          inlineData: {
            data: pdfBytesBase64,
            mimeType: 'application/pdf'
          }
        },
        { text: systemPrompt }
      ]
    });

    let rawText = response.text || '';
    let htmlResult = '';

    // Extract HTML block
    const match = rawText.match(/```html([\s\S]*?)```/);
    if (match) {
      htmlResult = match[1].trim();
    } else {
      const fallbackMatch = rawText.match(/<html[\s\S]*?<\/html>/i);
      if (fallbackMatch) {
         htmlResult = fallbackMatch[0].trim();
      } else {
         // Just take the text or wrap inside starter template
         htmlResult = rawText.trim();
      }
    }

    res.json({ html: htmlResult });
  } catch (err: any) {
    console.error('Gemini translate-pdf operational error:', err);
    res.status(500).json({ error: err.message || 'The AI translator is currently congested. Please review the file size and retry.' });
  }
});

// Gemini Endpoint 4: Extract PDF layout & contents in original language for live visual editing
app.post('/api/extract-pdf', async (req, res) => {
  try {
    const { pdfBytesBase64 } = req.body;
    if (!pdfBytesBase64) {
      return res.status(400).json({ error: 'Source PDF file content is required' });
    }

    console.log(`Starting Gemini PDF extraction, incoming base64 length: ${pdfBytesBase64.length}`);

    const systemPrompt = `You are a world-class Document Engineering & Layout OCR system.
Your goal is to parse the attached PDF document and reconstruct its detailed visual layout and text in its identical original language.
Reconstruct the document as a clean, professionally designed single-page or multi-page A4 sheet template using HTML and Tailwind CSS.
Follow these design and layout rules so it remains an executive-ready file:
- Include the Tailwind script tag: <script src="https://cdn.tailwindcss.com"></script>
- Use a highly polished, clean typography scale (such as Inter, clear sans-serif, system fonts).
- Keep exact margins, colors, alignments, structured experience rows, bullet points, headers, contact bars, and columns.
- The root of your output HTML should have appropriate margins, fit beautiful clean A4 aspect ratio layout bounds, and have clear visual background sections.
- Make all segments fully compliant, keeping lists, headers, contact descriptions, and text intact.
- Output STRICTLY valid HTML wrapped inside standard \`\`\`html and \`\`\` blocks. No introduction, markdown descriptions, or conversational remarks. Output only the HTML itself.`;

    const response = await generateContentWithRetry({
      model: 'models/gemini-3.5-flash',
      contents: [
        {
          inlineData: {
            data: pdfBytesBase64,
            mimeType: 'application/pdf'
          }
        },
        { text: systemPrompt }
      ]
    });

    let rawText = response.text || '';
    let htmlResult = '';

    // Extract HTML block
    const match = rawText.match(/```html([\s\S]*?)```/);
    if (match) {
      htmlResult = match[1].trim();
    } else {
      const fallbackMatch = rawText.match(/<html[\s\S]*?<\/html>/i);
      if (fallbackMatch) {
         htmlResult = fallbackMatch[0].trim();
      } else {
         htmlResult = rawText.trim();
      }
    }

    res.json({ html: htmlResult });
  } catch (err: any) {
    console.error('Gemini extract-pdf operational error:', err);
    res.status(500).json({ error: err.message || 'The AI extraction engine is currently congested. Please review the file size and retry.' });
  }
});

// Vite Middleware integration for standard asset delivery
async function bootstrap() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[Dev] Integrated Vite assets middleware.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('[Prod] Serving build catalogs from /dist.');
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server launched and ready at http://localhost:${port}`);
  });
}

bootstrap();
