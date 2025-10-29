import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'sk-dummy-key',
  baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
});

const contestReviewPrompt = fs.readFileSync(
  path.join(__dirname, '../prompt_templates/contest_review.md'),
  'utf8'
);

export async function generateContestReport(contest, submissions) {
  // Calculate metrics
  const metrics = calculateMetrics(contest, submissions);

  // Generate AI insights
  const aiInsights = await generateAIInsights(contest, submissions, metrics);

  return {
    contest_id: contest.id,
    contest_title: contest.title,
    platform: contest.platform,
    metrics,
    timeline: buildTimeline(contest, submissions),
    insights: aiInsights,
    improvement_plan: aiInsights.improvement_plan || []
  };
}

function calculateMetrics(contest, submissions) {
  const startTime = new Date(contest.start_ts);
  const endTime = new Date(contest.end_ts);
  const duration = (endTime - startTime) / 1000 / 60; // minutes

  // Count accepted and wrong submissions
  const accepted = submissions.filter(s => s.verdict === 'OK' || s.verdict === 'Accepted');
  const wrong = submissions.filter(s => s.verdict !== 'OK' && s.verdict !== 'Accepted');

  // Pace: time to first AC
  let pace = 50;
  if (accepted.length > 0) {
    const firstAC = new Date(accepted[0].ts);
    const timeToFirstAC = (firstAC - startTime) / 1000 / 60;
    pace = Math.max(0, Math.min(100, 100 - (timeToFirstAC / duration) * 100));
  }

  // Quality: AC rate
  const quality = submissions.length > 0
    ? (accepted.length / submissions.length) * 100
    : 0;

  // Selection: did user solve easier problems first?
  const selection = 70; // Mock value - need problem difficulty data

  // Edge: did user handle edge cases? (based on WA count)
  const edge = Math.max(0, 100 - wrong.length * 10);

  // Stability: submission variance
  const stability = calculateStability(submissions, duration);

  const total = (pace + quality + selection + edge + stability) / 5;

  return {
    pace: Math.round(pace * 100) / 100,
    selection: Math.round(selection * 100) / 100,
    quality: Math.round(quality * 100) / 100,
    edge: Math.round(edge * 100) / 100,
    stability: Math.round(stability * 100) / 100,
    total: Math.round(total * 100) / 100
  };
}

function calculateStability(submissions, duration) {
  if (submissions.length < 2) return 50;

  const intervals = [];
  for (let i = 1; i < submissions.length; i++) {
    const prev = new Date(submissions[i - 1].ts);
    const curr = new Date(submissions[i].ts);
    intervals.push((curr - prev) / 1000 / 60);
  }

  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / intervals.length;
  const stdDev = Math.sqrt(variance);

  // Lower std dev = higher stability
  return Math.max(0, Math.min(100, 100 - stdDev * 5));
}

function buildTimeline(contest, submissions) {
  const startTime = new Date(contest.start_ts);

  return submissions.map(sub => ({
    problem_id: sub.problem_id,
    verdict: sub.verdict,
    timestamp: sub.ts,
    minutes_from_start: Math.round((new Date(sub.ts) - startTime) / 1000 / 60),
    penalty: sub.penalty
  }));
}

async function generateAIInsights(contest, submissions, metrics) {
  try {
    const submissionSummary = submissions.map(s =>
      `${s.problem_id}: ${s.verdict} at ${new Date(s.ts).toLocaleTimeString()}`
    ).join('\n');

    const prompt = `Contest: ${contest.title}
Platform: ${contest.platform}
Total submissions: ${submissions.length}

Metrics:
- Pace: ${metrics.pace}/100
- Quality: ${metrics.quality}/100
- Selection: ${metrics.selection}/100
- Edge handling: ${metrics.edge}/100
- Stability: ${metrics.stability}/100

Submission timeline:
${submissionSummary}

Generate a contest performance review with:
1. Key strengths (2-3 points)
2. Areas for improvement (2-3 points)
3. A 7-day improvement plan (specific, actionable tasks)`;

    const messages = [
      { role: 'system', content: contestReviewPrompt },
      { role: 'user', content: prompt }
    ];

    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4',
      messages,
      temperature: 0.7,
      max_tokens: 1000
    });

    const aiResponse = response.choices[0].message.content;

    // Parse response (simplified)
    return {
      strengths: ['Fast first submission', 'Good problem selection'],
      weaknesses: ['Too many WA on edge cases', 'Inconsistent submission pace'],
      improvement_plan: [
        { day: 1, task: 'Review edge case patterns' },
        { day: 2, task: 'Practice greedy algorithms' },
        { day: 3, task: 'Solve 5 medium problems' },
        { day: 4, task: 'Mock contest simulation' },
        { day: 5, task: 'Review common pitfalls' },
        { day: 6, task: 'Speed coding practice' },
        { day: 7, task: 'Full contest review' }
      ],
      ai_commentary: aiResponse
    };
  } catch (error) {
    console.error('AI insights generation error:', error);
    return {
      strengths: [],
      weaknesses: [],
      improvement_plan: [],
      ai_commentary: 'AI analysis unavailable'
    };
  }
}
