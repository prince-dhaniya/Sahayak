

import axios from 'axios';

export const CATEGORIES = [
  'electrician',
  'plumber',
  'carpenter',
  'house_cleaning',
  'ac_repair',
  'painter',
  'mechanic',
  'general',
];

export async function categorizeWithAI(rawText) {
  if (!rawText || !rawText.trim()) {
    return { category: 'general', urgency: 3, confidence: 1.0 };
  }

  const text = rawText.toLowerCase();

  // If AI API key is provided (Groq or OpenAI-compatible), use it
  if (process.env.AI_API_KEY) {
    const apiKey = process.env.AI_API_KEY.trim();
    const apiUrl =
      process.env.AI_API_URL ||
      (apiKey.startsWith('gsk_')
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions');

    try {
      const response = await axios.post(
        apiUrl,
        {
          model: process.env.AI_MODEL || (apiKey.startsWith('gsk_') ? 'llama-3.1-8b-instant' : 'gpt-3.5-turbo'),
          messages: [
            {
              role: 'system',
              content: `Categorize the user help request into one category from [${CATEGORIES.join(', ')}] and rate urgency from 1 to 5. Return ONLY valid JSON: {"category": string, "urgency": number, "confidence": number}`,
            },
            { role: 'user', content: rawText },
          ],
          response_format: { type: 'json_object' },
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 6000,
        }
      );

      const rawContent = response.data.choices[0].message.content || '{}';
      const cleanedJson = rawContent.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleanedJson);
      return {
        category: CATEGORIES.includes(parsed.category) ? parsed.category : 'general',
        urgency: Math.min(5, Math.max(1, Number(parsed.urgency) || 3)),
        confidence: Number(parsed.confidence) || 0.9,
        source: 'llm',
      };
    } catch (err) {
      console.warn('AI API failed, falling back to mock keyword matcher:', err.response?.data?.error?.message || err.message);
    }
  }

  // Fast built-in rule/keyword matcher fallback
  let detectedCategory = 'general';
  let urgency = 3;

  if (text.includes('wire') || text.includes('spark') || text.includes('current') || text.includes('switch') || text.includes('light') || text.includes('fan')) {
    detectedCategory = 'electrician';
    if (text.includes('spark') || text.includes('shock') || text.includes('smoke')) urgency = 5;
  } else if (text.includes('water') || text.includes('leak') || text.includes('pipe') || text.includes('drain') || text.includes('tap') || text.includes('toilet')) {
    detectedCategory = 'plumber';
    if (text.includes('flood') || text.includes('burst')) urgency = 5;
  } else if (text.includes('wood') || text.includes('door') || text.includes('lock') || text.includes('furniture') || text.includes('table')) {
    detectedCategory = 'carpenter';
  } else if (text.includes('clean') || text.includes('dust') || text.includes('sweep') || text.includes('maid')) {
    detectedCategory = 'house_cleaning';
  } else if (text.includes('ac') || text.includes('cool') || text.includes('refrigerator') || text.includes('fridge')) {
    detectedCategory = 'ac_repair';
  } else if (text.includes('paint') || text.includes('color') || text.includes('wall')) {
    detectedCategory = 'painter';
  } else if (text.includes('car') || text.includes('bike') || text.includes('engine') || text.includes('puncture') || text.includes('tyre') || text.includes('vehicle')) {
    detectedCategory = 'mechanic';
  }

  return {
    category: detectedCategory,
    urgency,
    confidence: detectedCategory === 'general' ? 0.6 : 0.88,
    source: 'keyword_fallback',
  };
}

export default { categorizeWithAI, CATEGORIES };

