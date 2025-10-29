import OpenAI from 'openai';
import pool from '../db/pool.js';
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

// 加载知识图谱
const knowledgeGraphOI = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/knowledge-graph-oi.json'), 'utf8')
);

const knowledgeGraphXCPC = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/knowledge-graph-xcpc.json'), 'utf8')
);

/**
 * 生成用户画像
 * @param {number} userId - 用户ID
 * @param {string} competitionType - 竞赛类型 'oi' | 'xcpc'
 */
export async function generateUserProfile(userId, competitionType = 'oi') {
  console.log(`生成用户画像：用户${userId}，竞赛类型${competitionType}`);

  // 1. 获取用户提交数据
  const submissions = await getUserSubmissions(userId);
  const contestSubmissions = await getContestSubmissions(userId);

  // 2. 分析代码错误模式
  const errorPatterns = await analyzeErrorPatterns(submissions);

  // 3. 识别知识点掌握情况
  const knowledgeMastery = await analyzeKnowledgeMastery(submissions, competitionType);

  // 4. 分析比赛表现
  const competitionAnalysis = await analyzeCompetitionPerformance(contestSubmissions);

  // 5. 生成学习建议
  const recommendations = await generateRecommendations(
    knowledgeMastery,
    errorPatterns,
    competitionType,
    knowledgeMastery.topicStats  // 传递topicStats
  );

  // 6. 组装用户画像
  const profile = {
    knowledge_mastery: knowledgeMastery,
    common_errors: errorPatterns,
    competition_strengths: competitionAnalysis.strengths,
    competition_weaknesses: competitionAnalysis.weaknesses,
    learning_characteristics: await analyzeLearningStyle(submissions),
    recommendations,
    metadata: {
      user_id: userId,
      competition_type: competitionType,
      analysis_time: new Date().toISOString(),
      total_submissions: submissions.length,
      ac_count: submissions.filter(s => s.status === 'Accepted' || s.status === 'AC').length
    }
  };

  // 7. 保存到数据库
  await saveUserProfile(userId, profile);

  return profile;
}

async function getUserSubmissions(userId) {
  const result = await pool.query(
    `SELECT * FROM submissions
     WHERE user_id = $1
     ORDER BY timestamp DESC
     LIMIT 200`,
    [userId]
  );
  return result.rows;
}

async function getContestSubmissions(userId) {
  const result = await pool.query(
    `SELECT cs.*, c.title, c.platform
     FROM contest_submissions cs
     JOIN contests c ON cs.contest_id = c.id
     WHERE cs.user_id = $1
     ORDER BY cs.ts DESC`,
    [userId]
  );
  return result.rows;
}

/**
 * 分析错误模式
 */
async function analyzeErrorPatterns(submissions) {
  const errorTypes = {
    'WA': 0,
    'TLE': 0,
    'MLE': 0,
    'RE': 0,
    'CE': 0,
    'Unknown': 0
  };

  const errorExamples = [];

  submissions.forEach(sub => {
    const status = sub.status;
    if (status !== 'Accepted' && status !== 'AC') {
      if (status.includes('Wrong')) errorTypes['WA']++;
      else if (status.includes('Time')) errorTypes['TLE']++;
      else if (status.includes('Memory')) errorTypes['MLE']++;
      else if (status.includes('Runtime') || status.includes('RE')) errorTypes['RE']++;
      else if (status.includes('Compilation') || status.includes('CE')) errorTypes['CE']++;
      else errorTypes['Unknown']++;

      if (errorExamples.length < 10) {
        errorExamples.push({
          problem_id: sub.problem_id,
          oj_name: sub.oj_name,
          status: sub.status,
          timestamp: sub.timestamp
        });
      }
    }
  });

  // 使用AI分析错误根因
  const patterns = await identifyErrorPatterns(errorTypes, errorExamples);

  return {
    description: patterns.summary,
    error_types: errorTypes,
    error_patterns: patterns.patterns,
    examples: errorExamples.slice(0, 5)
  };
}

async function identifyErrorPatterns(errorTypes, examples) {
  try {
    const prompt = `分析以下编程竞赛错误数据，识别常见错误模式：

错误统计：
${Object.entries(errorTypes).map(([type, count]) => `- ${type}: ${count}次`).join('\n')}

近期错误示例：
${examples.map(e => `${e.oj_name}/${e.problem_id}: ${e.status}`).join('\n')}

请生成JSON格式的分析结果：
{
  "summary": "错误模式总结（1-2句话）",
  "patterns": [
    {
      "error_type": "错误类型名称",
      "frequency": "high/medium/low",
      "root_cause": "根本原因分析",
      "examples": ["示例1", "示例2"]
    }
  ]
}`;

    const response = await getOpenAI().chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.5
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('AI分析错误模式失败:', error);
    return {
      summary: '数据不足，无法生成详细分析',
      patterns: []
    };
  }
}

/**
 * 通过网络搜索题解来分析题目知识点
 */
async function analyzeProblemsViaWebSearch(problems, knowledgeGraph, topicStats) {
  try {
    const fetch = (await import('node-fetch')).default;

    for (const problem of problems) {
      try {
        // 搜索 Codeforces 题解
        const searchQuery = `codeforces ${problem.problem_id} 题解 算法`;
        console.log(`网络搜索题目 ${problem.problem_id}: ${problem.problem_name}`);

        // 使用网络搜索获取题解内容
        let searchResults = [];

        try {
          // 尝试使用 DuckDuckGo 搜索（不需要API key）
          const duckUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(searchQuery)}`;
          const response = await fetch(duckUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 5000
          });

          if (response.ok) {
            const html = await response.text();

            // 简单提取搜索结果中的文本片段
            const snippetMatches = html.match(/class="result__snippet"[^>]*>([^<]+)/g) || [];
            searchResults = snippetMatches
              .map(m => m.replace(/class="result__snippet"[^>]*>/, '').trim())
              .filter(s => s.length > 10)
              .slice(0, 3);

            console.log(`  找到 ${searchResults.length} 条搜索结果片段`);
          }
        } catch (searchErr) {
          console.log(`  搜索引擎访问失败: ${searchErr.message}，使用AI分析题目`);
        }

        // 将搜索结果或题目信息发送给AI分析
        const knowledgePoints = await inferKnowledgePointsByAI(
          problem.problem_id,
          problem.problem_name,
          problem.rating,
          knowledgeGraph,
          searchResults.join('\n')
        );

        if (knowledgePoints.length > 0) {
          console.log(`  通过AI推断得到 ${knowledgePoints.length} 个知识点: ${knowledgePoints.map(k => k.name).join(', ')}`);

          // 将推断的知识点添加到统计中
          knowledgePoints.forEach(topic => {
            if (!topicStats[topic.id]) {
              topicStats[topic.id] = {
                id: topic.id,
                name: topic.name,
                level: topic.level,
                category: topic.category,
                ac_problems: [],
                fail_problems: [],
                total_attempts: 0
              };
            }

            topicStats[topic.id].total_attempts += problem.total_count;

            if (problem.has_ac) {
              if (topicStats[topic.id].ac_problems.length < 5) {
                topicStats[topic.id].ac_problems.push(problem.problem_id);
              }
            } else if (problem.fail_count > 0) {
              if (topicStats[topic.id].fail_problems.length < 3) {
                topicStats[topic.id].fail_problems.push(problem.problem_id);
              }
            }
          });
        }

        // 避免请求过快
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (err) {
        console.error(`  分析题目 ${problem.problem_id} 失败:`, err.message);
      }
    }
  } catch (error) {
    console.error('Web搜索分析失败:', error.message);
  }
}

/**
 * 使用 AI 根据题目信息推断知识点
 */
async function inferKnowledgePointsByAI(problemId, problemName, rating, knowledgeGraph, searchResults = '') {
  try {
    const openai = getOpenAI();

    // 准备知识图谱信息
    const knowledgeList = [];
    for (const level of Object.values(knowledgeGraph.levels)) {
      for (const category of Object.values(level.categories)) {
        for (const topic of category.topics) {
          knowledgeList.push({
            id: topic.id,
            name: topic.name,
            level: topic.level,
            category: category.name
          });
        }
      }
    }

    let prompt = `作为算法竞赛专家，分析这道Codeforces题目可能涉及的算法知识点：

题目ID: ${problemId}
题目名称: ${problemName}
难度分: ${rating || '未知'}`;

    // 如果有搜索结果，添加到prompt
    if (searchResults && searchResults.trim().length > 0) {
      prompt += `\n\n网络搜索到的题解片段：\n${searchResults.substring(0, 500)}`;
    }

    prompt += `\n\n请从以下知识点列表中选择最相关的2-3个：
${knowledgeList.slice(0, 30).map(k => `- ${k.name} (${k.category})`).join('\n')}

只返回知识点名称，用逗号分隔，例如：贪心,二分,数学基础`;

    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      messages: [
        { role: 'user', content: prompt }
      ],
      max_tokens: 100,
      temperature: 0.3
    });

    const result = response.choices[0].message.content.trim();
    const topicNames = result.split(/[,，、]/).map(s => s.trim()).filter(s => s);

    // 匹配知识点
    const matchedTopics = [];
    for (const topicName of topicNames) {
      for (const level of Object.values(knowledgeGraph.levels)) {
        for (const category of Object.values(level.categories)) {
          for (const topic of category.topics) {
            if (topic.name.includes(topicName) || topicName.includes(topic.name)) {
              matchedTopics.push({
                id: topic.id,
                name: topic.name,
                level: topic.level,
                category: category.name
              });
              break;
            }
          }
          if (matchedTopics.length >= 3) break;
        }
        if (matchedTopics.length >= 3) break;
      }
    }

    return matchedTopics;
  } catch (error) {
    console.error(`  AI推断知识点失败:`, error.message);
    return [];
  }
}

/**
 * 将 Codeforces 标签映射到知识图谱中的知识点
 */
function mapCodeforcesTagsToKnowledge(cfTags, knowledgeGraph) {
  const tagMapping = {
    // Codeforces标签 -> 知识图谱知识点ID
    'implementation': ['xcpc_basic_02'], // 模拟
    'math': ['xcpc_math_01', 'xcpc_math_02', 'xcpc_math_03'], // 数学基础
    'greedy': ['xcpc_basic_03'], // 贪心
    'brute force': ['xcpc_basic_01'], // 枚举
    'dp': ['xcpc_dp_01', 'xcpc_dp_02'], // 动态规划
    'data structures': ['xcpc_ds_03', 'xcpc_ds_04', 'xcpc_adv_ds_01'], // 数据结构
    'constructive algorithms': ['xcpc_basic_02'], // 构造算法-模拟
    'strings': ['xcpc_string_01', 'xcpc_string_02'], // 字符串
    'sortings': ['xcpc_basic_07'], // 排序
    'binary search': ['xcpc_basic_04'], // 二分
    'dfs and similar': ['xcpc_search_01'], // DFS
    'graphs': ['xcpc_graph_02', 'xcpc_graph_04'], // 图论
    'number theory': ['xcpc_expert_math_01'], // 数论
    'combinatorics': ['xcpc_math_04'], // 组合数学
    'two pointers': ['xcpc_basic_06'], // 双指针
    'bitmasks': ['xcpc_dp_05'], // 状压
    'trees': ['xcpc_graph_06', 'xcpc_graph_07', 'xcpc_dp_04'], // 树
    'dsu': ['xcpc_adv_ds_01'], // 并查集
    'shortest paths': ['xcpc_graph_04'], // 最短路
    'games': ['xcpc_expert_math_07'], // 博弈论
    'probabilities': ['xcpc_math_06'], // 概率
    'geometry': ['xcpc_geo_01', 'xcpc_geo_02'], // 几何
    'flows': ['xcpc_expert_graph_01'], // 网络流
    'string suffix structures': ['xcpc_expert_string_02', 'xcpc_expert_string_03'], // 后缀结构
    'hashing': ['xcpc_string_01'], // 哈希
    'divide and conquer': ['xcpc_misc_03'], // 分治
    'meet-in-the-middle': ['xcpc_basic_01'], // 枚举优化
    'fft': ['xcpc_expert_math_04'], // FFT
    'matrices': ['xcpc_math_05'] // 矩阵
  };

  const mappedKnowledgeIds = [];
  cfTags.forEach(tag => {
    const lowerTag = tag.toLowerCase();
    if (tagMapping[lowerTag]) {
      mappedKnowledgeIds.push(...tagMapping[lowerTag]);
    }
  });

  // 从知识图谱中查找对应的知识点详情
  const knowledgePoints = [];
  for (const level of Object.values(knowledgeGraph.levels)) {
    for (const category of Object.values(level.categories)) {
      for (const topic of category.topics) {
        if (mappedKnowledgeIds.includes(topic.id)) {
          knowledgePoints.push({
            id: topic.id,
            name: topic.name,
            level: topic.level,
            category: category.name
          });
        }
      }
    }
  }

  return knowledgePoints;
}

/**
 * 从 Codeforces API 获取题目标签
 */
async function fetchCodeforcesProblems() {
  try {
    console.log('正在从 Codeforces API 获取题目信息...');

    // 动态导入 node-fetch（兼容 Node.js < 18）
    const fetch = (await import('node-fetch')).default;

    const response = await fetch('https://codeforces.com/api/problemset.problems');
    const data = await response.json();

    if (data.status !== 'OK') {
      console.error('Codeforces API 错误:', data);
      return { problemMap: {}, problemList: [] };
    }

    const problemMap = {};
    const problemList = [];

    data.result.problems.forEach(problem => {
      const problemId = `${problem.contestId}${problem.index}`;
      const problemData = {
        id: problemId,
        contestId: problem.contestId,
        index: problem.index,
        name: problem.name,
        tags: problem.tags || [],
        rating: problem.rating
      };
      problemMap[problemId] = problemData;
      problemList.push(problemData);
    });

    console.log(`成功获取 ${Object.keys(problemMap).length} 道题目信息`);
    return { problemMap, problemList };
  } catch (error) {
    console.error('获取 Codeforces 题目信息失败:', error.message);
    return { problemMap: {}, problemList: [] };
  }
}

/**
 * 反向映射：从知识点名称找到对应的Codeforces标签
 */
function getCodeforcesTagsFromKnowledgePoint(knowledgePointName) {
  const reverseMapping = {
    '贪心': ['greedy'],
    '双指针': ['two pointers'],
    '字符串哈希': ['hashing', 'strings'],
    'KMP算法': ['strings'],
    '排序算法': ['sortings'],
    '模拟': ['implementation', 'constructive algorithms'],
    '图的遍历': ['graphs', 'dfs and similar'],
    '最短路算法': ['shortest paths', 'graphs'],
    '树的直径与重心': ['trees'],
    'LCA最近公共祖先': ['trees'],
    '树形DP': ['trees', 'dp'],
    '快速幂': ['math'],
    'GCD与LCM': ['math', 'number theory'],
    '素数判定': ['math', 'number theory'],
    '数论进阶': ['number theory', 'math'],
    '线性DP': ['dp'],
    '背包DP': ['dp'],
    '枚举': ['brute force'],
    '博弈论': ['games'],
    '二分': ['binary search'],
    'DFS深度优先搜索': ['dfs and similar'],
    '并查集': ['dsu', 'data structures'],
    '组合数学': ['combinatorics', 'math'],
    '状压DP': ['bitmasks', 'dp'],
    '哈希表': ['data structures'],
    '堆': ['data structures'],
    '概率论': ['probabilities', 'math']
  };

  return reverseMapping[knowledgePointName] || [];
}

/**
 * 从Codeforces查找更高难度的题目
 */
async function findHarderProblems(knowledgePointName, currentMaxRating, cfProblemList, solvedProblems) {
  const targetTags = getCodeforcesTagsFromKnowledgePoint(knowledgePointName);
  if (targetTags.length === 0) return [];

  // 目标难度：比当前最高难度高200-400分
  const targetMinRating = (currentMaxRating || 800) + 200;
  const targetMaxRating = targetMinRating + 400;

  console.log(`  为"${knowledgePointName}"寻找难度${targetMinRating}-${targetMaxRating}的题目，标签：${targetTags.join(', ')}`);

  // 筛选符合条件的题目
  const candidates = cfProblemList.filter(problem => {
    // 1. 必须有难度评分
    if (!problem.rating) return false;

    // 2. 难度在目标范围内
    if (problem.rating < targetMinRating || problem.rating > targetMaxRating) return false;

    // 3. 没有做过
    if (solvedProblems.has(problem.id)) return false;

    // 4. 标签匹配（至少包含一个目标标签）
    const hasMatchingTag = problem.tags.some(tag =>
      targetTags.some(targetTag => tag.toLowerCase() === targetTag.toLowerCase())
    );
    if (!hasMatchingTag) return false;

    return true;
  });

  // 按难度排序，返回前3道
  candidates.sort((a, b) => a.rating - b.rating);

  const result = candidates.slice(0, 3);
  console.log(`  找到 ${result.length} 道推荐题目`);

  return result;
}

/**
 * 分析知识点掌握情况
 */
async function analyzeKnowledgeMastery(submissions, competitionType) {
  if (submissions.length === 0) {
    return {
      description: `用户尚未提交任何题目`,
      mastered_topics: [],
      weak_topics: [],
      estimated_level: '未评估',
      overall_score: 0
    };
  }

  const acSubmissions = submissions.filter(s => s.status === 'Accepted' || s.status === 'AC');
  console.log(`正在分析用户的 ${submissions.length} 次提交（${acSubmissions.length} 次AC）的知识点...`);

  // 选择对应的知识图谱
  const knowledgeGraph = competitionType === 'oi' ? knowledgeGraphOI : knowledgeGraphXCPC;

  // 获取 Codeforces 题目信息
  const { problemMap: cfProblems, problemList: cfProblemList } = await fetchCodeforcesProblems();

  // 统计每个知识点的 AC 和失败情况
  const topicStats = {};
  let problemsWithTags = 0;
  let problemsWithoutTags = 0;

  // 按题目ID去重，统计每道题的提交情况
  const problemSubmissions = {};
  submissions.forEach(sub => {
    if (!problemSubmissions[sub.problem_id]) {
      problemSubmissions[sub.problem_id] = {
        problem_id: sub.problem_id,
        ac_count: 0,
        fail_count: 0,
        total_count: 0,
        has_ac: false
      };
    }
    problemSubmissions[sub.problem_id].total_count++;
    if (sub.status === 'Accepted' || sub.status === 'AC') {
      problemSubmissions[sub.problem_id].ac_count++;
      problemSubmissions[sub.problem_id].has_ac = true;
    } else {
      problemSubmissions[sub.problem_id].fail_count++;
    }
  });

  // 统计完全未AC的题目数量
  const neverACProblems = Object.values(problemSubmissions).filter(p => !p.has_ac);
  console.log(`题目统计：总共${Object.keys(problemSubmissions).length}道题，其中${neverACProblems.length}道从未AC`);

  // 收集没有标签的题目
  const problemsNeedingSearch = [];

  // 分析每道题目涉及的知识点
  for (const problemStat of Object.values(problemSubmissions)) {
    const problemInfo = cfProblems[problemStat.problem_id];

    if (problemInfo && problemInfo.tags.length > 0) {
      problemsWithTags++;

      // 将 Codeforces 标签映射到知识图谱
      const mappedTopics = mapCodeforcesTagsToKnowledge(problemInfo.tags, knowledgeGraph);

      mappedTopics.forEach(topic => {
        if (!topicStats[topic.id]) {
          topicStats[topic.id] = {
            id: topic.id,
            name: topic.name,
            level: topic.level,
            category: topic.category,
            ac_problems: [],
            fail_problems: [],
            total_attempts: 0
          };
        }

        topicStats[topic.id].total_attempts += problemStat.total_count;

        if (problemStat.has_ac) {
          if (topicStats[topic.id].ac_problems.length < 5) {
            topicStats[topic.id].ac_problems.push(problemStat.problem_id);
          }
        } else if (problemStat.fail_count > 0) {
          if (topicStats[topic.id].fail_problems.length < 3) {
            topicStats[topic.id].fail_problems.push(problemStat.problem_id);
          }
        }
      });
    } else {
      problemsWithoutTags++;
      // 记录需要搜索题解的题目（限制数量，避免过多请求）
      if (problemsNeedingSearch.length < 5 && problemInfo) {
        problemsNeedingSearch.push({
          problem_id: problemStat.problem_id,
          problem_name: problemInfo.name,
          rating: problemInfo.rating,
          ...problemStat
        });
      }
    }
  }

  // 对于没有标签的题目，通过搜索题解来推断知识点
  if (problemsNeedingSearch.length > 0) {
    console.log(`尝试通过搜索题解分析 ${problemsNeedingSearch.length} 道无标签题目...`);
    await analyzeProblemsViaWebSearch(problemsNeedingSearch, knowledgeGraph, topicStats);
  }

  const totalUniqueProblems = Object.keys(problemSubmissions).length;
  console.log(`在用户尝试的${totalUniqueProblems}道不同题目中：${problemsWithTags}道在Codeforces API找到标签，${problemsWithoutTags}道未找到`);
  console.log(`映射到知识图谱的 ${Object.keys(topicStats).length} 个知识点`);

  // 调试：显示每个知识点的AC和失败数量
  console.log('\n=== 知识点统计详情 ===');
  Object.values(topicStats).forEach(stat => {
    console.log(`${stat.name}: AC=${stat.ac_problems.length}, 失败=${stat.fail_problems.length}`);
  });

  // 显示未找到的题目ID（用于调试）
  if (problemsWithoutTags > 0) {
    const missingProblems = acSubmissions
      .filter(sub => !cfProblems[sub.problem_id] || cfProblems[sub.problem_id].tags.length === 0)
      .map(sub => sub.problem_id)
      .slice(0, 10);
    console.log(`未找到标签的题目示例: ${missingProblems.join(', ')}`);
  }

  // 识别掌握的知识点和薄弱知识点
  const mastered = [];
  const weak = [];

  // 根据知识点的AC和失败情况判断掌握程度
  for (const stats of Object.values(topicStats)) {
    const acCount = stats.ac_problems.length;
    const failCount = stats.fail_problems.length;
    const totalProblems = acCount + failCount;

    const levelName = stats.level <= 3 ? 'basic' : stats.level <= 6 ? 'intermediate' : 'advanced';

    // 判断掌握程度
    if (acCount >= 3) {
      // AC了3道以上，认为掌握
      const confidence = acCount >= 5 ? 'high' : 'medium';
      mastered.push({
        topic: stats.name,
        level: levelName,
        category: stats.category,
        confidence: confidence,
        evidence: `AC了${acCount}道题目` +
          (stats.ac_problems.length > 0 ? ` (${stats.ac_problems.slice(0, 3).join(', ')}${stats.ac_problems.length > 3 ? '...' : ''})` : '') +
          (failCount > 0 ? `，尝试失败${failCount}道` : '')
      });
    } else if (acCount === 0 && failCount > 0) {
      // 尝试过但从未AC，明显的薄弱点
      weak.push({
        topic: stats.name,
        level: levelName,
        category: stats.category,
        evidence: `尝试${failCount}道题目均未AC，需要重点加强` +
          (stats.fail_problems.length > 0 ? ` (失败题目: ${stats.fail_problems.slice(0, 3).join(', ')})` : '')
      });
    } else if (totalProblems >= 2) {
      // 尝试过2道以上但AC少于3道，认为薄弱
      weak.push({
        topic: stats.name,
        level: levelName,
        category: stats.category,
        evidence: `AC了${acCount}道，失败${failCount}道，需要加强练习` +
          (stats.fail_problems.length > 0 ? ` (失败题目: ${stats.fail_problems.slice(0, 2).join(', ')})` : '')
      });
    } else if (acCount > 0) {
      // 只AC了1-2道
      mastered.push({
        topic: stats.name,
        level: levelName,
        category: stats.category,
        confidence: 'low',
        evidence: `AC了${acCount}道题目` +
          (stats.ac_problems.length > 0 ? ` (${stats.ac_problems.join(', ')})` : '') +
          `，需要更多练习`
      });
    }
  }

  console.log(`知识点分析结果：掌握${mastered.length}个知识点，薄弱${weak.length}个知识点`);

  // Fallback：如果没有找到知识点（可能是API失败），使用通用评估
  if (mastered.length === 0 && weak.length === 0 && acSubmissions.length > 0) {
    console.log(`未找到题目标签，使用通用评估`);
    mastered.push({
      topic: '编程基础',
      level: 'basic',
      confidence: 'medium',
      evidence: `已AC ${acSubmissions.length} 道题目，具备基本的编程和算法能力`
    });

    if (acSubmissions.length < 50) {
      weak.push({
        topic: '知识点覆盖',
        level: 'intermediate',
        evidence: `题目数量较少，建议增加练习量以接触更多算法知识点`
      });
    }
  }

  // 估算整体水平
  const estimatedLevel = estimateLevel(mastered, weak);

  // 收集已解决的题目ID
  const solvedProblems = new Set();
  Object.keys(problemSubmissions).forEach(problemId => {
    solvedProblems.add(problemId);
  });

  // 计算每个知识点的最高题目难度
  const topicMaxRatings = {};
  for (const stats of Object.values(topicStats)) {
    let maxRating = 0;
    stats.ac_problems.forEach(problemId => {
      const problem = cfProblems[problemId];
      if (problem && problem.rating && problem.rating > maxRating) {
        maxRating = problem.rating;
      }
    });
    topicMaxRatings[stats.name] = maxRating;
  }

  return {
    description: `用户在${competitionType.toUpperCase()}竞赛中处于${estimatedLevel}水平`,
    mastered_topics: mastered.slice(0, 10),
    weak_topics: weak.slice(0, 10),
    estimated_level: estimatedLevel,
    overall_score: calculateOverallScore(mastered, weak),
    topicStats: topicStats, // 返回topicStats供推荐系统使用
    cfProblemList: cfProblemList, // 返回CF题目列表
    solvedProblems: solvedProblems, // 返回已解决题目集合
    topicMaxRatings: topicMaxRatings // 返回每个知识点的最高难度
  };
}

function getLevelName(level) {
  if (level <= 3) return 'basic';
  if (level <= 6) return 'intermediate';
  return 'advanced';
}

function estimateLevel(mastered, weak) {
  const avgLevel = mastered.reduce((sum, t) => {
    const levelMap = { 'basic': 1, 'intermediate': 2, 'advanced': 3, 'entry': 1, 'improvement': 2, 'noi': 3 };
    return sum + (levelMap[t.level] || 1);
  }, 0) / (mastered.length || 1);

  if (avgLevel < 1.5) return '基础级';
  if (avgLevel < 2.5) return '进阶级';
  return '高级';
}

function calculateOverallScore(mastered, weak) {
  const masteredScore = mastered.length * 10;
  const weakPenalty = weak.length * 5;
  return Math.max(0, Math.min(100, masteredScore - weakPenalty));
}

/**
 * 分析比赛表现
 */
async function analyzeCompetitionPerformance(contestSubmissions) {
  // 分组统计
  const contests = {};

  contestSubmissions.forEach(sub => {
    if (!contests[sub.contest_id]) {
      contests[sub.contest_id] = {
        title: sub.title,
        platform: sub.platform,
        submissions: []
      };
    }
    contests[sub.contest_id].submissions.push(sub);
  });

  // 分析优势和劣势
  const strengths = [];
  const weaknesses = [];

  for (const [contestId, data] of Object.entries(contests)) {
    const acCount = data.submissions.filter(s => s.verdict === 'OK' || s.verdict === 'Accepted').length;
    const totalCount = data.submissions.length;
    const acRate = totalCount > 0 ? acCount / totalCount : 0;

    if (acRate > 0.7) {
      strengths.push({
        aspect: '高通过率',
        description: `在${data.title}中AC率达${(acRate * 100).toFixed(0)}%`,
        examples: [`${data.platform} - ${data.title}`]
      });
    } else if (acRate < 0.3) {
      weaknesses.push({
        aspect: '低通过率',
        description: `在${data.title}中AC率仅${(acRate * 100).toFixed(0)}%`,
        impact: '需加强算法基础'
      });
    }
  }

  return { strengths, weaknesses };
}

/**
 * 分析学习风格
 */
async function analyzeLearningStyle(submissions) {
  const resubmitCounts = {};

  submissions.forEach(sub => {
    const key = `${sub.oj_name}_${sub.problem_id}`;
    resubmitCounts[key] = (resubmitCounts[key] || 0) + 1;
  });

  const avgResubmits = Object.values(resubmitCounts).reduce((a, b) => a + b, 0) / (Object.keys(resubmitCounts).length || 1);

  return {
    description: avgResubmits > 3
      ? '实践驱动型学习者，偏好通过反复调试理解算法'
      : '理论驱动型学习者，倾向先理解再实现',
    learning_style: avgResubmits > 3 ? '实践探索型' : '理论优先型',
    engagement_level: 'high',
    persistence: avgResubmits > 5 ? 'very high' : 'high',
    code_quality: '待AI分析代码后评估'
  };
}

/**
 * 生成推荐
 */
async function generateRecommendations(knowledgeMastery, errorPatterns, competitionType, topicStats) {
  const weak = knowledgeMastery.weak_topics || [];
  const mastered = knowledgeMastery.mastered_topics || [];
  const cfProblemList = knowledgeMastery.cfProblemList || [];
  const solvedProblems = knowledgeMastery.solvedProblems || new Set();
  const topicMaxRatings = knowledgeMastery.topicMaxRatings || {};

  // 推荐所有薄弱知识点（优先级排序：完全未AC > AC少但失败多）
  const nextTopics = weak.map(topic => {
    // 判断优先级
    let priority = 'medium';
    if (topic.evidence.includes('均未AC')) {
      priority = 'high'; // 完全未AC的最优先
    } else if (topic.evidence.includes('AC了1道')) {
      priority = 'high'; // AC很少的也优先
    }

    return {
      topic: topic.topic,
      level: topic.level,
      priority: priority,
      reason: `解决当前薄弱环节：${topic.evidence}`,
      prerequisite_check: '需检查前置知识是否掌握'
    };
  });

  // 生成真实的推荐练习题目
  const recommendedProblems = [];

  // 1. 推荐薄弱知识点的失败题目（重新挑战）
  if (topicStats) {
    for (const weakTopic of weak.slice(0, 5)) {
      for (const stats of Object.values(topicStats)) {
        if (stats.name === weakTopic.topic && stats.fail_problems && stats.fail_problems.length > 0) {
          stats.fail_problems.slice(0, 2).forEach(problemId => {
            recommendedProblems.push({
              knowledge_point: weakTopic.topic,
              problem_id: problemId,
              oj_name: 'codeforces',
              difficulty: weakTopic.level,
              focus_area: '薄弱知识点',
              reason: '重新挑战',
              url: `https://codeforces.com/problemset/problem/${problemId.replace(/(\d+)([A-Z]\d*)/, '$1/$2')}`
            });
          });
          break;
        }
      }
    }

    // 2. 推荐已掌握知识点的更高难度题目（进阶提升）
    console.log('\n=== 为已掌握知识点推荐更高难度题目 ===');
    for (const masteredTopic of mastered.slice(0, 5)) {
      // 只推荐高信心掌握的知识点
      if (masteredTopic.confidence !== 'high') continue;

      const currentMaxRating = topicMaxRatings[masteredTopic.topic] || 800;
      console.log(`正在为"${masteredTopic.topic}"推荐题目（当前最高难度：${currentMaxRating}）`);

      const harderProblems = await findHarderProblems(
        masteredTopic.topic,
        currentMaxRating,
        cfProblemList,
        solvedProblems
      );

      harderProblems.forEach(problem => {
        recommendedProblems.push({
          knowledge_point: masteredTopic.topic,
          problem_id: problem.id,
          problem_name: problem.name,
          oj_name: 'codeforces',
          difficulty: masteredTopic.level,
          rating: problem.rating,
          focus_area: '已掌握知识点',
          reason: '进阶提升',
          url: `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`
        });
      });
    }
  }

  console.log(`推荐系统生成了 ${recommendedProblems.length} 道题目（${weak.length}个薄弱知识点，${mastered.filter(m => m.confidence === 'high').length}个已掌握知识点）`);

  return {
    next_topics: nextTopics,
    recommended_problems: recommendedProblems,
    learning_path: '建议按照：基础巩固 → 专题突破 → 综合提升 的路径学习'
  };
}


/**
 * 保存用户画像到数据库
 */
async function saveUserProfile(userId, profile) {
  // JSONB 类型会自动处理 JSON 对象，不需要手动 stringify
  await pool.query(
    `INSERT INTO user_profiles (user_id, profile_data, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (user_id)
     DO UPDATE SET profile_data = $2, updated_at = NOW()`,
    [userId, profile]
  );
  console.log(`保存用户${userId}画像成功，数据大小：${JSON.stringify(profile).length}字节`);
}

/**
 * 获取用户画像
 */
export async function getUserProfile(userId) {
  const result = await pool.query(
    'SELECT profile_data, updated_at FROM user_profiles WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 1',
    [userId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const profileData = result.rows[0].profile_data;
  console.log(`获取用户${userId}画像，数据大小：${JSON.stringify(profileData).length}字节`);
  console.log(`画像数据预览：`, JSON.stringify(profileData).substring(0, 300));
  return profileData;
}

