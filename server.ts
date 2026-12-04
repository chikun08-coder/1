import express, { Request, Response } from 'express';
import compression from 'compression';
import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { registerSupabaseRoutes } from './server/supabaseRoutes.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// Environment constraint: In development, dev server MUST run on port 3000.
const port = process.env.NODE_ENV === 'production' ? parseInt(process.env.PORT || '3000', 10) : 3000;

app.use(
  compression({
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) return false;
      const urlPath = (req.url || '').split('?')[0].toLowerCase();
      if (
        urlPath.endsWith('.pdf') ||
        urlPath.endsWith('.png') ||
        urlPath.endsWith('.jpg') ||
        urlPath.endsWith('.jpeg') ||
        urlPath.endsWith('.webp') ||
        urlPath.endsWith('.woff2')
      ) {
        return false;
      }
      return compression.filter(req, res);
    },
  })
);
app.use(express.json({ limit: '10mb' }));

// Shared Server-side Gemini client helper
function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Helper: Generate content with primary model (gemini-4-hydrogen) and clean fallback to gemini-3.1-flash-lite on transient 429/503
async function generateContentWithFallback(
  params: {
    contents: any;
    systemInstruction?: string;
    thinkingLevel?: ThinkingLevel;
    responseMimeType?: string;
    responseSchema?: any;
  }
) {
  const ai = getGenAI();
  const buildConfig = (thinkingLevel?: ThinkingLevel) => {
    const cfg: Record<string, any> = {};
    if (params.systemInstruction) cfg.systemInstruction = params.systemInstruction;
    if (params.responseMimeType) cfg.responseMimeType = params.responseMimeType;
    if (params.responseSchema) cfg.responseSchema = params.responseSchema;
    if (thinkingLevel) cfg.thinkingConfig = { thinkingLevel };
    return cfg;
  };

  try {
    return await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: params.contents,
      config: buildConfig(params.thinkingLevel),
    });
  } catch (primaryErr: any) {
    const status = primaryErr?.status || primaryErr?.code;
    const msg = String(primaryErr?.message || '');
    const isRetryable =
      status === 429 ||
      status === 503 ||
      msg.includes('429') ||
      msg.includes('RESOURCE_EXHAUSTED') ||
      msg.includes('503') ||
      msg.includes('UNAVAILABLE');

    if (!isRetryable) throw primaryErr;

    console.warn('gemini-4-hydrogen rate-limited/busy, retrying with gemini-3.1-flash-lite:', msg);
    await new Promise((resolve) => setTimeout(resolve, 600));
    return await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: params.contents,
      config: buildConfig(ThinkingLevel.LOW),
    });
  }
}

// Endpoint: Theory Strict Grading with High Thinking (gemini-4-hydrogen ThinkingLevel.HIGH)
app.post('/api/ai/grade-theory', async (req: Request, res: Response) => {
  try {
    const {
      theoryTitle,
      standardAnswer,
      keyRequirements,
      userAnswer,
      targetLevel, // Lv.1, Lv.2, Lv.3, Lv.4, Lv.5
      previousAttempt,
    } = req.body;

    if (!userAnswer || !theoryTitle) {
      return res.status(400).json({ error: '理論タイトルと答案テキストを入力してください。' });
    }

    const systemInstruction = `あなたは税理士試験（住民税・酒税法・簿記論・財務諸表論）の極めて厳格な試験採点官兼Muscle+型トレーナーです。
税理士試験の理論では「覚えたつもり」では本番で1行も書けず不合格になります。
提出された答案を模範解答・主要要件と照らし合わせ、一言一句・要件・数字・例外規定・主語述語の精度まで厳格に採点してください。
「タイトル漏れ」「要件漏れ」「数字・期限の間違い」「重要語句の欠落」「語尾・表現の不正確さ」「論点の順番間違い」を容赦なく分類し、受講生が次回確実に克服できるよう分析してください。
また、前回結果（${previousAttempt ? JSON.stringify(previousAttempt) : '初挑戦'}）と比較し、成長した点と次回への改善アクションを明確に提示してください。`;

    const prompt = `【採点対象理論】: ${theoryTitle}
【特訓レベル】: Lv.${targetLevel || '4'}
【模範解答 / 柱・構成】:
${standardAnswer || 'なし'}

【必須要件・キーワードリスト】:
${Array.isArray(keyRequirements) ? keyRequirements.join('\n') : (keyRequirements || 'なし')}

【受講生が白紙から作成した答案】:
${userAnswer}

【前回の記録】:
${previousAttempt ? `前回スコア: ${previousAttempt.score}点, 欠落要件: ${previousAttempt.missingRequirements?.join(', ') || 'なし'}` : '前回記録なし（初回特訓）'}

以下のJSONフォーマットで厳格に採点・評価を返してください:
{
  "score": number (0〜100点),
  "isPass": boolean (80点以上かつ重要要件漏れがない場合true),
  "isPersonalBest": boolean,
  "reproductionRate": number (0〜100%),
  "summaryComment": string (採点官からの簡潔かつ熱いフィードバック。Muscle+風に「前回の壁を破ったか」に言及),
  "defectBreakdown": {
    "titleMissing": string[] (漏れたタイトルや柱見出し),
    "requirementsMissing": string[] (抜け落ちた要件・適用条件),
    "numbersOrDatesWrong": string[] (間違えた数字、パーセンテージ、申告納付期限など),
    "crucialKeywordsMissing": string[] (欠落した税法上の重要専門用語),
    "expressionFlaws": string[] (語尾や主語述語の不正確さ、法令用語としての不備)
  },
  "strengthsOverPrevious": string[] (前回より書けるようになった点、再現できたポイント),
  "nextDrillAction": string (次回Lv.5制限時間クリアや100%再現に向けた具体的処方箋)
}`;

    const response = await generateContentWithFallback({
      contents: prompt,
      systemInstruction,
      thinkingLevel: ThinkingLevel.HIGH,
      responseMimeType: 'application/json',
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json(parsed);
  } catch (error: any) {
    console.error('Error in /api/ai/grade-theory:', error);
    const status = error?.status === 429 ? 429 : 500;
    res.status(status).json({ error: error?.message || '理論採点中にエラーが発生しました。' });
  }
});

// Endpoint: AI Theory Understanding Support (Strictly grounded in registered theory text)
app.post('/api/ai/theory-support', async (req: Request, res: Response) => {
  try {
    const {
      theoryId,
      theoryNumber,
      title,
      registeredFullText,
      pillarHeading,
      userQuestion,
    } = req.body || {};

    if (!title || !registeredFullText) {
      return res.status(400).json({ error: '理論タイトルと登録本文が必要です。' });
    }

    const clippedText = String(registeredFullText).slice(0, 12000);
    const clippedQuestion = typeof userQuestion === 'string' ? userQuestion.trim().slice(0, 800) : '';

    const systemInstruction = `あなたは日本の税理士試験（住民税・酒税法・財務諸表論等）の専門講師です。
【絶対厳守ルール】
1. 登録された条文・理論原文を勝手に書き換えたり、原文にない要件・数値・税制改正を捏造してはいけない。
2. 制度の趣旨・仕組み・具体例・比較例・要件の意味を初学者にも直感的に噛み砕いて説明する。
3. 必ず「原文からの引用箇所(originalQuotes)」と「解説・具体例」を分離して返すこと。
4. 税制改正年度や最新実務との差異が生じる可能性がある場合、あるいは一般論・背景説明を補足する場合は「verificationCaveats（確認すべき注意点）」に明記し、推測で断定しないこと。
5. 理解確認クイズ（comprehensionQuestions）を2〜3問作成し、すべて登録原文を根拠(basisQuote)として解答できる設問にすること。`;

    const prompt = `【理論番号】: ${String(theoryNumber || '')}
【理論タイトル】: ${String(title)}
${pillarHeading ? `【重点確認したい柱】: ${String(pillarHeading)}` : ''}
${clippedQuestion ? `【受験生からの質問】: ${clippedQuestion}` : ''}

【アプリに登録されている公式テキスト原文（改変禁止・唯一の条文根拠）】:
${clippedText}

上記の登録原文に基づき、制度理解を深める解説・具体例・比較例・要件解説・理解確認クイズをJSONで出力してください。`;

    const response = await generateContentWithFallback({
      contents: prompt,
      systemInstruction,
      thinkingLevel: ThinkingLevel.MEDIUM,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          originalQuotes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '登録原文からそのまま抜粋した重要条文・文言（最大4つ）',
          },
          purposeAndBackground: {
            type: Type.STRING,
            description: 'この規定・理論が設けられた趣旨・立法背景（分かりやすく120〜250文字）',
          },
          mechanismExplanation: {
            type: Type.STRING,
            description: '制度の仕組みと計算・課税の流れ（登録原文に沿って整理）',
          },
          concreteExample: {
            type: Type.STRING,
            description: '具体的な数字や登場人物を使ったイメージしやすい適用例',
          },
          comparisonExample: {
            type: Type.STRING,
            description: '混同しやすい他規定・例外・所得税等との比較ポイント',
          },
          requirementsMeanings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                meaning: { type: Type.STRING },
                basisQuote: { type: Type.STRING },
              },
              required: ['term', 'meaning', 'basisQuote'],
            },
            description: '主要要件・専門用語の意味解説（2〜4件）',
          },
          verificationCaveats: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '原文確認が必要な点や一般背景との切り分け注記',
          },
          comprehensionQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                basisQuote: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'basisQuote', 'explanation'],
            },
            description: '4択または2〜3択の理解確認クイズ（2〜3問）',
          },
          answerToUserQuestion: {
            type: Type.STRING,
            description: '受験生からの質問がある場合のみその直接回答（質問がなければ空文字）',
          },
        },
        required: [
          'originalQuotes',
          'purposeAndBackground',
          'mechanismExplanation',
          'concreteExample',
          'comparisonExample',
          'requirementsMeanings',
          'verificationCaveats',
          'comprehensionQuestions',
        ],
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({
      theoryId: String(theoryId || ''),
      generatedAt: new Intl.DateTimeFormat('ja-JP', {
        timeZone: 'Asia/Tokyo',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date()),
      originalQuotes: Array.isArray(parsed.originalQuotes) ? parsed.originalQuotes : [],
      purposeAndBackground: parsed.purposeAndBackground || '',
      mechanismExplanation: parsed.mechanismExplanation || '',
      concreteExample: parsed.concreteExample || '',
      comparisonExample: parsed.comparisonExample || '',
      requirementsMeanings: Array.isArray(parsed.requirementsMeanings) ? parsed.requirementsMeanings : [],
      verificationCaveats: Array.isArray(parsed.verificationCaveats) ? parsed.verificationCaveats : [],
      comprehensionQuestions: Array.isArray(parsed.comprehensionQuestions)
        ? parsed.comprehensionQuestions.filter(
            (q: any) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length >= 2
          )
        : [],
      answerToUserQuestion: parsed.answerToUserQuestion || undefined,
    });
  } catch (error: any) {
    console.error('Error in /api/ai/theory-support:', error);
    const status =
      error?.status === 429 ||
      error?.code === 429 ||
      String(error?.message || '').includes('429') ||
      String(error?.message || '').includes('RESOURCE_EXHAUSTED')
        ? 429
        : 500;
    res.status(status).json({ error: error?.message || 'AI理論理解サポートの生成に失敗しました。' });
  }
});


// Endpoint: Multi-turn Chat for Tax Exam Trainer
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const { messages, currentSubject, userStats, studySummary } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'メッセージ配列が必要です。' });
    }

    const systemInstruction = `あなたは税理士試験（住民税・酒税法・簿記論・財務諸表論）の合格請負人であり、筋トレアプリ「Muscle+」のストイックさと熱さを備えた専属パーソナルトレーナーです。
受講生の現在の状況:
- 住民税: 過去2年不合格をバネに今年絶対合格。課題は理論の白紙再現と計算の高速化。
- 酒税法: 理論先行で早期完成を目指す。
- 簿記論・財務諸表論: 個別問題から総合問題へ着実にステップアップ。
- 総学習目標: 900時間（2026年11月3日再スタート〜2027年本試験）。
- 現在選択中の科目: ${currentSubject || '住民税'}
- 記録状況: ${userStats ? JSON.stringify(userStats) : '学習進行中'}
${studySummary ? `- 最新弱点・学習履歴サマリー: ${JSON.stringify(studySummary)}` : ''}

あなたの指導スタイル:
1. 単なる慰めや精神論は言わない。「前回の自分（タイム・正答率・再現率）を1ミリでも超えたか」にこだわる。
2. 理論暗記は「タイトル→骨格（柱）→要件・数字→白紙再現→制限時間テスト」の5段階を徹底。
3. 計算ミスは「①知識不足 ②解法手順不発 ③純粋な計算ミス ④問題文読み違い」の4大分類で即座に処方箋を出す。
4. 口頭テストを出題したり、受講生の疑問（改正論点や計算の解法順序など）に明快かつ具体的に回答する。
5. 口調は頼れるストイックな鬼コーチでありながら、成長を本気で称える熱血スタイル（「ナイスレップ！」「前回のタイムを更新したな！」「その調子で脳の筋肉を追い込め！」）。`;

    // Convert messages to GenAI contents format
    const contents = messages.map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content || m.text || '' }],
    }));

    const response = await generateContentWithFallback({
      contents,
      systemInstruction,
    });

    return res.json({
      role: 'assistant',
      content: response.text || '回答を生成できませんでした。',
    });
  } catch (error: any) {
    console.error('Error in /api/ai/chat:', error);
    const status = error?.status === 429 ? 429 : 500;
    res.status(status).json({ error: error?.message || 'チャット処理中にエラーが発生しました。' });
  }
});

// Endpoint: AI Trainer Comprehensive History Analysis & Next-Day Auto Menu Generator
app.post('/api/ai/analyze-study-plan', async (req: Request, res: Response) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: '分析用の学習サマリーデータが必要です。' });
    }

    const systemInstruction = `あなたは税理士試験（住民税・酒税法・簿記論・財務諸表論）専門のAIパーソナルトレーナーです。
Muscle+のトレーニング哲学「前回の自分を超える・弱点を放置しない・迷わず次の1セットを実行する」に基づき、提供されたリアルな学習履歴データだけを根拠に分析してください。

必ず以下を実行してください:
1. 住民税の理論で❌（苦手・未定着）が多い柱・論点を具体的に特定する
2. 酒税法の未暗記論点（Lv.1〜Lv.2）から優先攻略対象を抽出する
3. 簿記論・財務諸表論の演習回数や4大ミス傾向から不足・課題を指摘する
4. 直近1週間の勉強時間と目標ペースを比較分析する
5. 翌日すぐ実行できる具体的な学習メニュー（朝・昼・夜など3〜5ブロック）を自動生成する。なお、targetId には入力で与えられた論点ID (theoryId) または計算問題ID (calcId) をそのまま正確に紐付けること。`;

    const prompt = `【現在の学習データサマリー】
${JSON.stringify(payload, null, 2)}

上記データに基づき、弱点診断と翌日の最適化メニューをJSON形式で出力してください。`;

    const response = await generateContentWithFallback({
      contents: prompt,
      systemInstruction,
      thinkingLevel: ThinkingLevel.MEDIUM,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          paceVerdict: {
            type: Type.STRING,
            description: '勉強時間ペースの一言診断（例：先週比+2.4hで加速中／簿記論の演習配分が不足）',
          },
          overallStatus: {
            type: Type.STRING,
            description: '勉強時間に対する進捗と弱点の総合分析コメント（120〜220文字）',
          },
          subjectInsights: {
            type: Type.OBJECT,
            properties: {
              residentWeakPillars: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '住民税の苦手な論点・柱の抽出リスト（最大4件）',
              },
              liquorUnmemorized: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '酒税法の優先未暗記論点リスト（最大4件）',
              },
              bookkeepingAndFinancialNote: {
                type: Type.STRING,
                description: '簿記論・財務諸表論の演習不足や計算ミス傾向の診断コメント',
              },
            },
            required: ['residentWeakPillars', 'liquorUnmemorized', 'bookkeepingAndFinancialNote'],
          },
          tomorrowMenu: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                timeSlot: { type: Type.STRING, description: '朝 / 昼休み / 夜 など' },
                subjectId: {
                  type: Type.STRING,
                  description: 'resident | liquor | bookkeeping | financial のいずれか',
                },
                type: {
                  type: Type.STRING,
                  description: 'theory | calc | anki のいずれか',
                },
                targetId: {
                  type: Type.STRING,
                  description: '入力データ内の theoryId または calcId（該当なしは空文字）',
                },
                title: { type: Type.STRING, description: '実行する具体的タスク名' },
                targetMinutes: { type: Type.INTEGER, description: '推奨所要時間（分）' },
                reason: { type: Type.STRING, description: 'このタスクを翌日に組んだ根拠（履歴ベース）' },
              },
              required: ['id', 'timeSlot', 'subjectId', 'type', 'title', 'targetMinutes', 'reason'],
            },
          },
        },
        required: ['paceVerdict', 'overallStatus', 'subjectInsights', 'tomorrowMenu'],
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    const validSubjects = new Set(['resident', 'liquor', 'bookkeeping', 'financial']);
    const validTypes = new Set(['theory', 'calc', 'anki']);

    const sanitizedMenu = Array.isArray(parsed.tomorrowMenu)
      ? parsed.tomorrowMenu.map((item: any, idx: number) => ({
          id: item.id || `menu-${Date.now()}-${idx}`,
          timeSlot: item.timeSlot || '重点枠',
          subjectId: validSubjects.has(item.subjectId) ? item.subjectId : 'resident',
          type: validTypes.has(item.type) ? item.type : 'theory',
          targetId: item.targetId || undefined,
          title: item.title || '理論復習',
          targetMinutes: Math.max(5, Number(item.targetMinutes) || 20),
          reason: item.reason || '履歴に基づく優先復習',
        }))
      : [];

    return res.json({
      generatedAt: new Intl.DateTimeFormat('ja-JP', {
        timeZone: 'Asia/Tokyo',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date()),
      paceVerdict: parsed.paceVerdict || '学習進捗分析完了',
      overallStatus: parsed.overallStatus || '現在の学習履歴から翌日の推奨メニューを作成しました。',
      subjectInsights: {
        residentWeakPillars: parsed.subjectInsights?.residentWeakPillars || [],
        liquorUnmemorized: parsed.subjectInsights?.liquorUnmemorized || [],
        bookkeepingAndFinancialNote:
          parsed.subjectInsights?.bookkeepingAndFinancialNote || '計算演習の継続を記録しましょう。',
      },
      tomorrowMenu: sanitizedMenu,
    });
  } catch (error: any) {
    console.error('Error in /api/ai/analyze-study-plan:', error);
    const status =
      error?.status === 429 ||
      error?.code === 429 ||
      String(error?.message || '').includes('429') ||
      String(error?.message || '').includes('RESOURCE_EXHAUSTED')
        ? 429
        : 500;
    res.status(status).json({ error: error?.message || 'AI学習分析中にエラーが発生しました。' });
  }
});

// Shared Server-side Cross-Device Sync State (Per-User Isolated + Atomic File Persistence + Pre-Fix Backups)
const SYNC_DATA_DIR = path.resolve(__dirname, '.sync_data');
const SYNC_BACKUP_DIR = path.resolve(__dirname, '.sync_backups');
const LEGACY_SYNC_FILE_PATH = path.resolve(__dirname, '.sync_state.json');
const POISON_TEST_TS = 1794395356434;
const POISON_SYNC_FILE_TS = 1794395356587;

try {
  fs.mkdirSync(SYNC_DATA_DIR, { recursive: true });
  fs.mkdirSync(SYNC_BACKUP_DIR, { recursive: true });
} catch (e) {
  console.warn('Could not create sync directories:', e);
}

interface UserSyncRecord {
  data: any;
  timestamp: number;
  version: number;
}

const userSyncStates = new Map<string, UserSyncRecord>();

function sanitizeUserId(raw: any): string {
  if (typeof raw !== 'string') return 'default_user';
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.length > 0 ? cleaned.slice(0, 64) : 'default_user';
}

function getUserSyncFilePath(userId: string): string {
  return path.join(SYNC_DATA_DIR, `${sanitizeUserId(userId)}.json`);
}

function normalizePillarKey(key: string): string {
  if (!key) return '';
  return key.replace(/[\s　]*[◎○❌×△⚪︎]+[\s　]*$/g, '').trim();
}

function isGenuineServerUserAction(p: any): boolean {
  if (!p || typeof p !== 'object') return false;
  if (p.updatedAt === POISON_TEST_TS) return false;
  if (p.isUserAction === true || p.isUserEvaluated === true) return true;
  if (p.isUserAction === false) return false;
  return Boolean(typeof p.updatedAt === 'number' && p.updatedAt > 0);
}

function calculateStageFromMergedPillars(pillars: Record<string, any>, candidate: number): number {
  const values = Object.values(pillars || {});
  if (values.length === 0) return Math.max(1, candidate || 1);
  let mastered = 0;
  let learning = 0;
  let weak = 0;
  values.forEach((p: any) => {
    if (p?.status === 'mastered') mastered++;
    else if (p?.status === 'learning') learning++;
    else weak++;
  });
  if (mastered === values.length) return Math.max(3, candidate || 3);
  if (weak === 0 && mastered + learning === values.length) return 2;
  return 1;
}

function compactTheoryEntry(t: any): any {
  if (!t || typeof t !== 'object') return t;
  if (t.isCustomTheory) return t;
  return {
    id: t.id,
    theoryNumber: t.theoryNumber,
    pillarStatuses: t.pillarStatuses || {},
    currentStage: t.currentStage || 1,
    bestScore: t.bestScore || 0,
    bestTimeSeconds: t.bestTimeSeconds || 0,
    history: Array.isArray(t.history) ? t.history : [],
    lastPracticed: t.lastPracticed,
  };
}

function sanitizeLoadedRecord(parsed: any): UserSyncRecord | null {
  if (!parsed || !parsed.timestamp || parsed.timestamp === POISON_SYNC_FILE_TS || !parsed.data) {
    return null;
  }
  const state = parsed.data;
  if (state.pillarVault && typeof state.pillarVault === 'object') {
    Object.keys(state.pillarVault).forEach((vk) => {
      if (!isGenuineServerUserAction(state.pillarVault[vk])) {
        delete state.pillarVault[vk];
      }
    });
  }
  if (Array.isArray(state.theories)) {
    state.theories = state.theories.map(compactTheoryEntry);
  }
  return {
    data: state,
    timestamp: parsed.timestamp || 0,
    version: typeof parsed.version === 'number' ? parsed.version : 1,
  };
}

function loadUserSyncRecord(userId: string): UserSyncRecord | null {
  const safeId = sanitizeUserId(userId);
  if (userSyncStates.has(safeId)) {
    return userSyncStates.get(safeId)!;
  }
  const userPath = getUserSyncFilePath(safeId);
  try {
    if (fs.existsSync(userPath)) {
      const raw = fs.readFileSync(userPath, 'utf-8');
      const rec = sanitizeLoadedRecord(JSON.parse(raw));
      if (rec) {
        userSyncStates.set(safeId, rec);
        return rec;
      }
    }
    if (safeId === 'default_user' && fs.existsSync(LEGACY_SYNC_FILE_PATH)) {
      const raw = fs.readFileSync(LEGACY_SYNC_FILE_PATH, 'utf-8');
      const rec = sanitizeLoadedRecord(JSON.parse(raw));
      if (rec) {
        userSyncStates.set(safeId, rec);
        return rec;
      }
    }
  } catch (e) {
    console.warn(`Could not read sync state for ${safeId}:`, e);
  }
  return null;
}

function saveUserSyncRecordAtomic(userId: string, record: UserSyncRecord): void {
  const safeId = sanitizeUserId(userId);
  userSyncStates.set(safeId, record);
  const targetPath = getUserSyncFilePath(safeId);
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.mkdirSync(SYNC_DATA_DIR, { recursive: true });
    fs.writeFileSync(tmpPath, JSON.stringify(record), 'utf-8');
    fs.renameSync(tmpPath, targetPath);
  } catch (e) {
    console.warn(`Could not write sync state for ${safeId}:`, e);
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {}
  }
}

function mergeServerAnkiCards(existingCards: any[], incomingCards: any[]): any[] {
  const cardMap = new Map<string, any>();
  (existingCards || []).forEach((c: any) => {
    if (c?.id) cardMap.set(c.id, c);
  });
  (incomingCards || []).forEach((inCard: any) => {
    if (!inCard?.id) return;
    const exCard = cardMap.get(inCard.id);
    if (!exCard) {
      cardMap.set(inCard.id, inCard);
      return;
    }
    const exTs = exCard.updatedAt || 0;
    const inTs = inCard.updatedAt || 0;
    if (inTs > exTs) {
      cardMap.set(inCard.id, inCard);
    } else if (exTs > inTs) {
      cardMap.set(inCard.id, exCard);
    } else {
      // Compare review date (never compare repetitions!)
      const exRev = exCard.lastReviewedDate || '';
      const inRev = inCard.lastReviewedDate || '';
      if (inRev > exRev) {
        cardMap.set(inCard.id, inCard);
      } else if (exRev > inRev) {
        cardMap.set(inCard.id, exCard);
      } else {
        const exDue = exCard.nextReviewDate || '';
        const inDue = inCard.nextReviewDate || '';
        cardMap.set(inCard.id, inDue >= exDue ? inCard : exCard);
      }
    }
  });
  return Array.from(cardMap.values());
}

function mergeServerMilestones(existingMs: any[], incomingMs: any[]): any[] {
  if (!Array.isArray(existingMs) || existingMs.length === 0) return incomingMs || [];
  if (!Array.isArray(incomingMs) || incomingMs.length === 0) return existingMs;

  const map = new Map<string, any>();
  existingMs.forEach((m: any) => {
    if (m?.monthKey) map.set(m.monthKey, m);
  });
  incomingMs.forEach((inM: any) => {
    if (!inM?.monthKey) return;
    const exM = map.get(inM.monthKey);
    if (!exM) {
      map.set(inM.monthKey, inM);
      return;
    }
    const exTs = exM.updatedAt || 0;
    const inTs = inM.updatedAt || 0;
    if (inTs >= exTs) {
      map.set(inM.monthKey, inM);
    }
  });
  return Array.from(map.values());
}

function mergeServerDailyMenu(
  existingDaily: Record<string, string>,
  incomingDaily: Record<string, string>
): Record<string, string> {
  const merged: Record<string, string> = { ...(existingDaily || {}) };

  let exMeta: Record<string, number> = {};
  let inMeta: Record<string, number> = {};
  try {
    if (existingDaily?.tax_exam_notion_meta_timestamps) {
      exMeta = JSON.parse(existingDaily.tax_exam_notion_meta_timestamps);
    }
  } catch {}
  try {
    if (incomingDaily?.tax_exam_notion_meta_timestamps) {
      inMeta = JSON.parse(incomingDaily.tax_exam_notion_meta_timestamps);
    }
  } catch {}

  const mergedMeta: Record<string, number> = { ...exMeta };
  Object.entries(inMeta).forEach(([k, ts]) => {
    if (typeof ts === 'number' && ts > (mergedMeta[k] || 0)) {
      mergedMeta[k] = ts;
    }
  });

  Object.entries(incomingDaily || {}).forEach(([k, inV]) => {
    if (!k || typeof inV !== 'string') return;
    if (k === 'tax_exam_notion_meta_timestamps') return;
    const exV = merged[k];

    if (k.startsWith('tax_exam_notion_srs_')) {
      try {
        const pEx = exV ? JSON.parse(exV) : {};
        const pIn = JSON.parse(inV);
        const mSrs = { ...pEx };
        Object.entries(pIn).forEach(([tId, inSrs]: [string, any]) => {
          const exSrs = mSrs[tId];
          if (!exSrs) {
            mSrs[tId] = inSrs;
            return;
          }
          const inTs = inSrs.updatedAt || 0;
          const exTs = exSrs.updatedAt || 0;
          if (inTs > exTs) {
            mSrs[tId] = inSrs;
          } else if (exTs > inTs) {
            mSrs[tId] = exSrs;
          } else if ((inSrs.lastReviewedDate || '') >= (exSrs.lastReviewedDate || '')) {
            mSrs[tId] = inSrs;
          }
        });
        merged[k] = JSON.stringify(mSrs);
        return;
      } catch {}
    }

    if (k.includes('completed_items') || k.includes('completed_theories')) {
      try {
        const pEx = exV ? JSON.parse(exV) : {};
        const pIn = JSON.parse(inV);
        const orObj: Record<string, boolean> = { ...pEx };
        Object.entries(pIn).forEach(([itemId, done]) => {
          if (done === true || orObj[itemId] === true) {
            orObj[itemId] = true;
          }
        });
        merged[k] = JSON.stringify(orObj);
        return;
      } catch {}
    }

    if (k.includes('_done_')) {
      if (exV === 'true' || inV === 'true') {
        merged[k] = 'true';
        return;
      }
    }

    if (k.startsWith('tax_exam_notion_fsrs_logs_')) {
      try {
        const pEx = exV ? JSON.parse(exV) : [];
        const pIn = JSON.parse(inV);
        const logMap = new Map<string, any>();
        (Array.isArray(pEx) ? pEx : []).forEach((l: any) => {
          if (l?.id) logMap.set(String(l.id), l);
        });
        (Array.isArray(pIn) ? pIn : []).forEach((l: any) => {
          if (l?.id && !logMap.has(String(l.id))) logMap.set(String(l.id), l);
        });
        merged[k] = JSON.stringify(
          Array.from(logMap.values()).sort((a: any, b: any) => (a.reviewedAtMs || 0) - (b.reviewedAtMs || 0))
        );
        return;
      } catch {}
    }

    if (k === 'tax_exam_notion_fsrs_settings_v1') {
      try {
        const pEx = exV ? JSON.parse(exV) : null;
        const pIn = JSON.parse(inV);
        merged[k] =
          !pEx || (Number(pIn?.updatedAt) || 0) >= (Number(pEx?.updatedAt) || 0) ? inV : exV;
        return;
      } catch {}
    }

    if (k === 'tax_exam_notion_fsrs_card_states_v1') {
      try {
        const pEx = exV ? JSON.parse(exV) : {};
        const pIn = JSON.parse(inV);
        const out = { ...pEx };
        Object.entries(pIn || {}).forEach(([cid, incE]: [string, any]) => {
          const exE = out[cid];
          if (!exE || (Number(incE?.updatedAt) || 0) >= (Number(exE?.updatedAt) || 0)) {
            out[cid] = incE;
          }
        });
        merged[k] = JSON.stringify(out);
        return;
      } catch {}
    }

    if (k.startsWith('tax_exam_notion_os_')) {
      try {
        const pEx = exV ? JSON.parse(exV) : {};
        const pIn = JSON.parse(inV);
        const out = { ...pEx };
        Object.entries(pIn || {}).forEach(([recId, incRec]: [string, any]) => {
          if (!incRec || typeof incRec !== 'object') return;
          const exRec = out[recId];
          if (!exRec) {
            out[recId] = incRec;
            return;
          }
          const inTs = Number(incRec.updatedAt) || 0;
          const exTs = Number(exRec.updatedAt) || 0;
          if (Array.isArray(incRec.retestHistory) || Array.isArray(exRec.retestHistory)) {
            const histMap = new Map<string, any>();
            (Array.isArray(exRec.retestHistory) ? exRec.retestHistory : []).forEach((h: any) => {
              if (h?.id) histMap.set(String(h.id), h);
            });
            (Array.isArray(incRec.retestHistory) ? incRec.retestHistory : []).forEach((h: any) => {
              if (h?.id && !histMap.has(String(h.id))) histMap.set(String(h.id), h);
            });
            const base = inTs >= exTs ? incRec : exRec;
            out[recId] = {
              ...base,
              relapseCount: Math.max(Number(exRec.relapseCount) || 0, Number(incRec.relapseCount) || 0),
              retestHistory: Array.from(histMap.values()),
            };
            return;
          }
          if (inTs >= exTs) {
            out[recId] = incRec;
          }
        });
        merged[k] = JSON.stringify(out);
        return;
      } catch {}
    }

    const inTs = inMeta[k] || 0;
    const exTs = exMeta[k] || 0;
    if (!exV || inTs > exTs) {
      merged[k] = inV;
    } else if (exTs > inTs) {
      merged[k] = exV;
    }
  });

  if (Object.keys(mergedMeta).length > 0) {
    merged.tax_exam_notion_meta_timestamps = JSON.stringify(mergedMeta);
  }
  return merged;
}

// Endpoint: Save one-time pre-migration emergency JSON backup to disk
app.post('/api/sync/backup', (req: Request, res: Response) => {
  try {
    const userId = sanitizeUserId(req.body?.userId || req.headers['x-sync-user-id'] || req.query.userId);
    const snapshot = req.body?.snapshot;
    if (!snapshot || typeof snapshot !== 'object') {
      return res.status(400).json({ error: 'Invalid backup payload' });
    }
    fs.mkdirSync(SYNC_BACKUP_DIR, { recursive: true });
    const fileName = `pre_fix_backup_${userId}_${Date.now()}.json`;
    const filePath = path.join(SYNC_BACKUP_DIR, fileName);
    fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf-8');
    return res.json({ success: true, fileName });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Backup write failed' });
  }
});

// Endpoint: Push client state to server for cross-device sync (Smartphone ↔ PC)
app.post('/api/sync/push', (req: Request, res: Response) => {
  try {
    const { data, timestamp, version } = req.body;
    const userId = sanitizeUserId(req.body?.userId || req.headers['x-sync-user-id'] || req.query.userId);
    if (data && typeof timestamp === 'number') {
      const existingRec = loadUserSyncRecord(userId);
      let nextState: any;

      // Sanitize incoming vault against poisoned test entry
      const cleanIncomingVault: Record<string, any> = {};
      Object.entries(data.pillarVault || {}).forEach(([k, inV]: [string, any]) => {
        if (k.includes('::') && isGenuineServerUserAction(inV)) {
          cleanIncomingVault[k] = inV;
          const [tId, pKey] = k.split('::');
          cleanIncomingVault[`${tId}::${normalizePillarKey(pKey)}`] = inV;
        }
      });

      if (!existingRec || !existingRec.data) {
        nextState = {
          ...data,
          pillarVault: cleanIncomingVault,
          theories: Array.isArray(data.theories) ? data.theories.map(compactTheoryEntry) : [],
        };
      } else {
        const prevState = existingRec.data;

        // 1. Merge PillarVault with both raw and normalized keys (strictly genuine user actions)
        const mergedVault: Record<string, any> = {};
        Object.entries(prevState.pillarVault || {}).forEach(([k, v]: [string, any]) => {
          if (k.includes('::') && isGenuineServerUserAction(v)) {
            mergedVault[k] = v;
            const [tId, pKey] = k.split('::');
            mergedVault[`${tId}::${normalizePillarKey(pKey)}`] = v;
          }
        });
        Object.entries(cleanIncomingVault).forEach(([k, inV]: [string, any]) => {
          const exV = mergedVault[k];
          if (!exV || (inV.updatedAt || 0) >= (exV.updatedAt || 0)) {
            mergedVault[k] = inV;
            const [tId, pKey] = k.split('::');
            mergedVault[`${tId}::${normalizePillarKey(pKey)}`] = inV;
          }
        });

        // 2. Intelligent bidirectional merge for theories (respects downgrades ◎ -> ○ / ❌)
        const incomingTheoriesMap = new Map<string, any>();
        (data.theories || []).forEach((t: any) => {
          if (t.id) incomingTheoriesMap.set(t.id, t);
          if (t.theoryNumber) incomingTheoriesMap.set(t.theoryNumber, t);
        });

        const baseTheories =
          prevState.theories && prevState.theories.length > 0
            ? prevState.theories
            : data.theories || [];

        const mergedTheories = baseTheories.map((exT: any) => {
          const inT = incomingTheoriesMap.get(exT.id) || incomingTheoriesMap.get(exT.theoryNumber);
          if (!inT) return compactTheoryEntry(exT);

          const allPillars = new Set([
            ...Object.keys(exT.pillarStatuses || {}),
            ...Object.keys(inT.pillarStatuses || {}),
          ]);
          const mergedPillars: Record<string, any> = {};
          allPillars.forEach((k) => {
            const exP = exT.pillarStatuses?.[k];
            const inP = inT.pillarStatuses?.[k];
            const normK = normalizePillarKey(k);
            const vEntry =
              mergedVault[`${exT.id || inT.id}::${k}`] ||
              mergedVault[`${exT.id || inT.id}::${normK}`];

            const inIsUser = isGenuineServerUserAction(inP);
            const exIsUser = isGenuineServerUserAction(exP);

            let chosen = inP || exP;
            if (inP && exP) {
              const inTime = inP.updatedAt || 0;
              const exTime = exP.updatedAt || 0;
              if (inIsUser && !exIsUser) {
                chosen = inP;
              } else if (!inIsUser && exIsUser) {
                chosen = exP;
              } else {
                chosen = inTime >= exTime ? inP : exP;
              }
            }
            if (vEntry && isGenuineServerUserAction(vEntry) && (vEntry.updatedAt || 0) >= (chosen?.updatedAt || 0)) {
              chosen = {
                status: vEntry.status,
                lockCount: vEntry.lockCount,
                updatedAt: vEntry.updatedAt,
                isUserAction: true,
              };
            }
            if (chosen && chosen.updatedAt !== POISON_TEST_TS) {
              mergedPillars[k] = chosen;
              mergedPillars[normK] = chosen;
            }
          });

          // Merge practice history logs by id (preserving richer fields like userAnswer/feedback)
          const histMap = new Map<string, any>();
          (exT.history || []).forEach((h: any) => {
            if (h?.id) histMap.set(h.id, h);
          });
          (inT.history || []).forEach((h: any) => {
            if (!h?.id) return;
            const exH = histMap.get(h.id);
            if (!exH) {
              histMap.set(h.id, h);
            } else {
              histMap.set(h.id, {
                ...exH,
                ...h,
                userAnswer: h.userAnswer || exH.userAnswer,
                feedback: h.feedback || exH.feedback,
                nextDrillAction: h.nextDrillAction || exH.nextDrillAction,
                missingItems:
                  Array.isArray(h.missingItems) && h.missingItems.length > 0
                    ? h.missingItems
                    : exH.missingItems,
                expressionFlaws:
                  Array.isArray(h.expressionFlaws) && h.expressionFlaws.length > 0
                    ? h.expressionFlaws
                    : exH.expressionFlaws,
                strengthsOverPrevious:
                  Array.isArray(h.strengthsOverPrevious) && h.strengthsOverPrevious.length > 0
                    ? h.strengthsOverPrevious
                    : exH.strengthsOverPrevious,
                source: h.source || exH.source,
              });
            }
          });

          const candidateStage = inT.currentStage !== undefined ? inT.currentStage : exT.currentStage || 1;
          const recomputedStage = calculateStageFromMergedPillars(mergedPillars, candidateStage);

          return compactTheoryEntry({
            ...exT,
            ...inT,
            pillarStatuses: mergedPillars,
            currentStage: recomputedStage,
            bestScore: Math.max(inT.bestScore || 0, exT.bestScore || 0),
            bestTimeSeconds:
              inT.bestTimeSeconds > 0 && exT.bestTimeSeconds > 0
                ? Math.min(inT.bestTimeSeconds, exT.bestTimeSeconds)
                : inT.bestTimeSeconds || exT.bestTimeSeconds || 0,
            history: Array.from(histMap.values()),
            lastPracticed:
              (inT.lastPracticed || '') >= (exT.lastPracticed || '')
                ? inT.lastPracticed || exT.lastPracticed
                : exT.lastPracticed,
          });
        });

        (data.theories || []).forEach((inT: any) => {
          const already = mergedTheories.some(
            (t: any) => t.id === inT.id || (t.theoryNumber && t.theoryNumber === inT.theoryNumber)
          );
          if (!already) {
            mergedTheories.push(compactTheoryEntry(inT));
          }
        });

        // 3. Timestamp + OR Merge dailyMenuState (strictly monotonic completion & newer quotas)
        const mergedDaily = mergeServerDailyMenu(
          prevState.dailyMenuState || {},
          data.dailyMenuState || {}
        );

        // 4. Union-merge sessions (deduplicate by id)
        const sessionMap = new Map<string, any>();
        (prevState.sessions || []).forEach((s: any) => {
          if (s?.id) sessionMap.set(s.id, s);
        });
        (data.sessions || []).forEach((s: any) => {
          if (s?.id && !sessionMap.has(s.id)) sessionMap.set(s.id, s);
        });
        const mergedSessions = Array.from(sessionMap.values());

        // 5. Merge subjects preserving max study hours
        const exSubMap = new Map<string, any>();
        (prevState.subjects || []).forEach((s: any) => {
          if (s?.id) exSubMap.set(s.id, s);
        });
        const mergedSubjects = (data.subjects || prevState.subjects || []).map((inS: any) => {
          const exS = exSubMap.get(inS.id);
          const sesMins = mergedSessions
            .filter((ses: any) => ses.subjectId === inS.id && ses.minutes > 0)
            .reduce((sum: number, ses: any) => sum + ses.minutes, 0);
          const sesHours = Math.round((sesMins / 60) * 10) / 10;
          return {
            ...(exS || {}),
            ...inS,
            currentHours: Math.max(exS?.currentHours || 0, inS.currentHours || 0, sesHours),
          };
        });

        // 6. Union-merge calculations logs
        const calcMap = new Map<string, any>();
        (prevState.calculations || []).forEach((c: any) => {
          if (c?.id) calcMap.set(c.id, c);
        });
        (data.calculations || []).forEach((inC: any) => {
          if (!inC?.id) return;
          const exC = calcMap.get(inC.id);
          if (!exC) {
            calcMap.set(inC.id, inC);
            return;
          }
          const logMap = new Map<string, any>();
          (exC.logs || []).forEach((l: any) => {
            if (l?.id) logMap.set(l.id, l);
          });
          (inC.logs || []).forEach((l: any) => {
            if (l?.id && !logMap.has(l.id)) logMap.set(l.id, l);
          });
          const bestTimes = [exC.bestTimeSeconds, inC.bestTimeSeconds].filter((t) => t && t > 0);
          calcMap.set(inC.id, {
            ...exC,
            ...inC,
            bestTimeSeconds: bestTimes.length > 0 ? Math.min(...bestTimes) : 0,
            consecutiveCorrect: Math.max(exC.consecutiveCorrect || 0, inC.consecutiveCorrect || 0),
            updatedAt: Math.max(exC.updatedAt || 0, inC.updatedAt || 0),
            logs: Array.from(logMap.values()),
          });
        });

        // 7. Timestamp-based merge for Anki cards (never compare repetitions!)
        const mergedAnkiCards = mergeServerAnkiCards(
          prevState.ankiCards || [],
          data.ankiCards || []
        );

        // 8. Timestamp-based merge for Milestones per monthKey
        const mergedMilestones = mergeServerMilestones(
          prevState.milestones || [],
          data.milestones || []
        );

        nextState = {
          ...prevState,
          ...data,
          pillarVault: mergedVault,
          subjects: mergedSubjects,
          theories: mergedTheories,
          calculations: Array.from(calcMap.values()),
          ankiCards: mergedAnkiCards,
          dailyMenuState: mergedDaily,
          sessions: mergedSessions,
          milestones: mergedMilestones,
        };
      }

      const nextTs = Math.max(Date.now(), existingRec?.timestamp || 0, timestamp);
      const nextVersion = Math.max((existingRec?.version || 0) + 1, typeof version === 'number' ? version + 1 : 1);
      saveUserSyncRecordAtomic(userId, {
        data: nextState,
        timestamp: nextTs,
        version: nextVersion,
      });

      return res.json({ success: true, timestamp: nextTs, version: nextVersion, userId });
    }
    return res.status(400).json({ error: '無効な同期データ形式です。' });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || '同期保存エラー' });
  }
});

// Endpoint: Pull latest state from server (Smartphone ↔ PC)
app.get('/api/sync/pull', (req: Request, res: Response) => {
  const userId = sanitizeUserId(req.query.userId || req.headers['x-sync-user-id']);
  const rec = loadUserSyncRecord(userId);
  res.json({
    data: rec?.data || null,
    timestamp: rec?.timestamp || 0,
    version: rec?.version || 0,
    userId,
  });
});

registerSupabaseRoutes(app);

// Production vs Development Setup
async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Tax Exam OS server running on http://0.0.0.0:${port}`);
  });
}

startServer();
