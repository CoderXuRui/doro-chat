import { Message } from '../types';
import { AI_API_ENDPOINT, AI_MODEL, getSystemInstruction } from '../constants/config';
import { DoroStyle } from '../constants/config';

type FetchAIResponseParams = {
  prompt: string;
  history: Message[];
  style?: DoroStyle;
};

export const fetchAIResponse = async ({
  prompt,
  history,
  style = 'dark',
}: FetchAIResponseParams): Promise<string> => {
  const formattedHistory = history.map((msg) => ({
    role: msg.role === 'model' ? 'assistant' : 'user',
    content: msg.content,
  }));

  const response = await fetch(AI_API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: AI_MODEL,
      messages: [
        { role: 'system', content: getSystemInstruction(style) },
        ...formattedHistory,
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
};

export const parseEmotionFromResponse = (text: string): { emotion: string; cleanText: string } => {
  const match = text.match(/^\[(.*?)\]/);
  let emotion = '[NORMAL]';
  let cleanText = text;

  if (match) {
    emotion = `[${match[1]}]`;
    cleanText = text.replace(/^\[.*?\]\s*/, '');
  }

  return { emotion, cleanText };
};
