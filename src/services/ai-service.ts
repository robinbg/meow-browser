import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 延迟初始化 OpenAI 客户端，确保环境变量已加载
let openaiClient = null;
function getOpenAI() {
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || 'sk-dummy-key',
      baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
    });
  }
  return openaiClient;
}

// Load prompt templates
const socraticPrompt = fs.readFileSync(
  path.join(__dirname, '../prompt_templates/socratic.md'),
  'utf8'
);

const explainPrompt = fs.readFileSync(
  path.join(__dirname, '../prompt_templates/explain.md'),
  'utf8'
);

export async function explainCode({ code, language, error, problem_description }) {
  try {
    const messages = [
      { role: 'system', content: explainPrompt },
      {
        role: 'user',
        content: `Problem: ${problem_description || 'Not provided'}

Language: ${language || 'Unknown'}
Error/Verdict: ${error || 'Wrong Answer'}

Code:
\`\`\`${language}
${code}
\`\`\`

Please provide a Socratic analysis of this code without giving direct solutions.`
      }
    ];

    const response = await getOpenAI().chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4',
      messages,
      temperature: 0.7,
      max_tokens: 800
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI API error:', error);
    return 'AI service is currently unavailable. Please try again later.';
  }
}

export async function askSocratic({ question, context, problem_id }) {
  try {
    const messages = [
      { role: 'system', content: socraticPrompt },
      {
        role: 'user',
        content: `Problem ID: ${problem_id || 'Unknown'}
Context: ${context || 'None'}

User question: ${question}`
      }
    ];

    const response = await getOpenAI().chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4',
      messages,
      temperature: 0.8,
      max_tokens: 600
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI API error:', error);
    return 'AI service is currently unavailable. Please try again later.';
  }
}
