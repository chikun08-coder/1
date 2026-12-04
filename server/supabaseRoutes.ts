import type { Express, Request, Response, NextFunction } from 'express';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

const adminAuth = getAuth();

export interface SupabaseAuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
}

const REQUIRED_TABLES = [
  'user_profiles',
  'theory_progress',
  'study_sessions',
  'calculations',
  'anki_cards',
  'milestones',
  'daily_menus',
] as const;

let cachedClient: SupabaseClient | null = null;
let cachedEnvSignature = '';

function getSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) return null;

  const sig = `${url}::${serviceKey.slice(0, 12)}`;
  if (!cachedClient || cachedEnvSignature !== sig) {
    cachedClient = createClient(url, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    cachedEnvSignature = sig;
  }
  return cachedClient;
}

function sanitizeId(raw: unknown, fallback = 'item'): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

async function requireFirebaseAuth(
  req: SupabaseAuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing Bearer token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    next();
  } catch (err: any) {
    console.error('Supabase route Firebase token verification failed:', err?.message || err);
    res.status(401).json({ error: 'Unauthorized: Invalid Firebase ID token' });
  }
}

async function upsertInChunks(
  supabase: SupabaseClient,
  table: string,
  rows: Record<string, any>[],
  onConflict: string,
  chunkSize = 100
): Promise<number> {
  if (!Array.isArray(rows) || rows.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict });
    if (error) {
      throw new Error(`[${table}] ${error.message}`);
    }
    total += chunk.length;
  }
  return total;
}

function mapTheoryToRow(uid: string, t: Record<string, any>): Record<string, any> {
  return {
    owner_id: uid,
    theory_id: sanitizeId(t.theoryId || t.id, 'theory'),
    theory_number: String(t.theoryNumber || t.id || '1-1').slice(0, 32),
    current_stage: Math.min(5, Math.max(1, Number(t.currentStage) || 1)),
    best_score: Math.min(100, Math.max(0, Number(t.bestScore) || 0)),
    best_time_seconds: Math.max(0, Number(t.bestTimeSeconds) || 0),
    last_practiced: t.lastPracticed ? String(t.lastPracticed).slice(0, 32) : null,
    pillar_statuses: t.pillarStatuses && typeof t.pillarStatuses === 'object' ? t.pillarStatuses : {},
    history: Array.isArray(t.history) ? t.history.slice(-100) : [],
    srs: t.srs && typeof t.srs === 'object' ? t.srs : null,
    is_custom_theory: Boolean(t.isCustomTheory),
    custom_title: t.customTitle ? String(t.customTitle).slice(0, 200) : null,
    custom_category: t.customCategory ? String(t.customCategory).slice(0, 100) : null,
    custom_subject_id: t.customSubjectId ? String(t.customSubjectId).slice(0, 32) : null,
    custom_lv4_full_text: t.customLv4FullText ? String(t.customLv4FullText).slice(0, 30000) : null,
    custom_lv2_outline: Array.isArray(t.customLv2Outline) ? t.customLv2Outline : null,
    custom_lv3_key_requirements: Array.isArray(t.customLv3KeyRequirements)
      ? t.customLv3KeyRequirements
      : null,
  };
}

function mapSessionToRow(uid: string, s: Record<string, any>): Record<string, any> {
  return {
    owner_id: uid,
    session_id: sanitizeId(s.sessionId || s.id, `ses-${Date.now()}`),
    date: String(s.date || '').slice(0, 32),
    subject_id: String(s.subjectId || 'resident').slice(0, 32),
    minutes: Math.min(1440, Math.max(0, Math.round(Number(s.minutes) || 0))),
    type: String(s.type || 'theory').slice(0, 32),
    notes: String(s.notes || '').slice(0, 500),
  };
}

function mapCalcToRow(uid: string, c: Record<string, any>): Record<string, any> {
  return {
    owner_id: uid,
    calc_id: sanitizeId(c.calcId || c.id, `calc-${Date.now()}`),
    subject_id: String(c.subjectId || 'resident').slice(0, 32),
    title: String(c.title || '計算問題').slice(0, 200),
    category: String(c.category || '').slice(0, 100),
    target_time_seconds: Math.max(0, Math.round(Number(c.targetTimeSeconds) || 600)),
    best_time_seconds: Math.max(0, Math.round(Number(c.bestTimeSeconds) || 0)),
    consecutive_correct: Math.max(0, Math.round(Number(c.consecutiveCorrect) || 0)),
    logs: Array.isArray(c.logs) ? c.logs.slice(0, 100) : [],
    client_updated_at: Math.max(0, Math.round(Number(c.clientUpdatedAt) || 0)),
  };
}

function mapAnkiToRow(uid: string, a: Record<string, any>): Record<string, any> {
  return {
    owner_id: uid,
    card_id: sanitizeId(a.cardId || a.id, `anki-${Date.now()}`),
    subject_id: String(a.subjectId || 'resident').slice(0, 32),
    theory_id: a.theoryId ? String(a.theoryId).slice(0, 128) : null,
    deck_name: String(a.deckName || '住民税::計算過去問::TAC過去問').slice(0, 200),
    front: (String(a.front || '').trim() || '...').slice(0, 2000),
    back: (String(a.back || '').trim() || '...').slice(0, 4000),
    commute_front: a.commuteFront ? String(a.commuteFront).slice(0, 2000) : null,
    commute_back: a.commuteBack ? String(a.commuteBack).slice(0, 4000) : null,
    key_point: a.keyPoint ? String(a.keyPoint).slice(0, 500) : null,
    source_exam: a.sourceExam ? String(a.sourceExam).slice(0, 100) : null,
    tag: a.tag ? String(a.tag).slice(0, 100) : 'TaxExam',
    interval_days: Math.max(0, Number(a.intervalDays) || 0),
    repetitions: Math.max(0, Math.round(Number(a.repetitions) || 0)),
    ease_factor: Math.max(1.0, Number(a.easeFactor) || 2.5),
    learning_step: typeof a.learningStep === 'number' ? Math.max(0, Math.round(a.learningStep)) : null,
    relearning: typeof a.relearning === 'boolean' ? a.relearning : null,
    due_at: typeof a.dueAt === 'number' && a.dueAt >= 0 ? Math.round(a.dueAt) : null,
    lapses: Math.max(0, Math.round(Number(a.lapses) || 0)),
    is_deleted: Boolean(a.isDeleted),
    deck_moved_at: typeof a.deckMovedAt === 'number' && a.deckMovedAt > 0 ? Math.round(a.deckMovedAt) : null,
    next_review_date: String(a.nextReviewDate || '').slice(0, 32),
    last_reviewed_date: a.lastReviewedDate ? String(a.lastReviewedDate).slice(0, 32) : null,
    client_updated_at: Math.max(0, Math.round(Number(a.clientUpdatedAt) || 0)),
  };
}

function mapMilestoneToRow(uid: string, m: Record<string, any>): Record<string, any> {
  return {
    owner_id: uid,
    month_key: sanitizeId(m.monthKey, '2026-11'),
    label: String(m.label || m.monthKey || '').slice(0, 64),
    phase: String(m.phase || 'basic').slice(0, 32),
    phase_name: String(m.phaseName || '').slice(0, 64),
    target_mastered_pillars: Math.max(0, Math.round(Number(m.targetMasteredPillars) || 0)),
    target_total_hours: Math.max(0, Math.round(Number(m.targetTotalHours) || 0)),
    focus_theories_note: String(m.focusTheoriesNote || '').slice(0, 300),
    client_updated_at: Math.max(0, Math.round(Number(m.clientUpdatedAt) || 0)),
  };
}

function mapDailyMenuToRow(uid: string, d: Record<string, any>): Record<string, any> {
  return {
    owner_id: uid,
    menu_key: sanitizeId(d.menuKey, 'menu'),
    kind: String(d.kind || 'done_flag').slice(0, 32),
    completed_ids: d.completedIds && typeof d.completedIds === 'object' ? d.completedIds : null,
    done_flag: typeof d.doneFlag === 'boolean' ? d.doneFlag : null,
    num_value: typeof d.numValue === 'number' ? Math.round(d.numValue) : null,
    id_list: Array.isArray(d.idList) ? d.idList : null,
    review_counts: d.reviewCounts && typeof d.reviewCounts === 'object' ? d.reviewCounts : null,
    client_updated_at: Math.max(0, Math.round(Number(d.clientUpdatedAt) || 0)),
  };
}

export function registerSupabaseRoutes(app: Express): void {
  // Status check (never leaks credentials)
  app.get('/api/supabase/status', async (_req: Request, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.json({
        configured: false,
        tablesReady: false,
        missingTables: [...REQUIRED_TABLES],
      });
      return;
    }

    try {
      const checks = await Promise.all(
        REQUIRED_TABLES.map(async (tbl) => {
          const { error } = await supabase.from(tbl).select('owner_id', { head: true, count: 'exact' }).limit(1);
          return { tbl, ok: !error };
        })
      );
      const missingTables = checks.filter((c) => !c.ok).map((c) => c.tbl);
      res.json({
        configured: true,
        tablesReady: missingTables.length === 0,
        missingTables,
      });
    } catch (err: any) {
      res.json({
        configured: true,
        tablesReady: false,
        missingTables: [...REQUIRED_TABLES],
        error: err?.message || 'Supabase status check failed',
      });
    }
  });

  // Hydrate all user collections in parallel
  app.get('/api/supabase/hydrate', requireFirebaseAuth, async (req: SupabaseAuthRequest, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase is not configured', code: 'SUPABASE_NOT_CONFIGURED' });
      return;
    }

    const uid = sanitizeId(req.firebaseUser!.uid);
    try {
      const [profileRes, theoryRes, sessionRes, calcRes, ankiRes, milestoneRes, dailyRes] =
        await Promise.all([
          supabase.from('user_profiles').select('*').eq('owner_id', uid).maybeSingle(),
          supabase.from('theory_progress').select('*').eq('owner_id', uid),
          supabase.from('study_sessions').select('*').eq('owner_id', uid),
          supabase.from('calculations').select('*').eq('owner_id', uid),
          supabase.from('anki_cards').select('*').eq('owner_id', uid),
          supabase.from('milestones').select('*').eq('owner_id', uid),
          supabase.from('daily_menus').select('*').eq('owner_id', uid),
        ]);

      const firstError =
        profileRes.error ||
        theoryRes.error ||
        sessionRes.error ||
        calcRes.error ||
        ankiRes.error ||
        milestoneRes.error ||
        dailyRes.error;

      if (firstError) {
        res.status(500).json({ error: firstError.message });
        return;
      }

      res.json({
        profile: profileRes.data || null,
        theoryProgress: theoryRes.data || [],
        studySessions: sessionRes.data || [],
        calculations: calcRes.data || [],
        ankiCards: ankiRes.data || [],
        milestones: milestoneRes.data || [],
        dailyMenus: dailyRes.data || [],
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to hydrate from Supabase' });
    }
  });

  // Upsert user profile (subjects + sync_version)
  app.post('/api/supabase/profile', requireFirebaseAuth, async (req: SupabaseAuthRequest, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase is not configured', code: 'SUPABASE_NOT_CONFIGURED' });
      return;
    }

    const uid = sanitizeId(req.firebaseUser!.uid);
    const { email, displayName, subjects, syncVersion } = req.body || {};
    try {
      const { error } = await supabase.from('user_profiles').upsert(
        {
          owner_id: uid,
          email: String(email || req.firebaseUser?.email || `${uid}@google-user.local`).slice(0, 256),
          display_name: displayName ? String(displayName).slice(0, 128) : null,
          subjects: Array.isArray(subjects) ? subjects.slice(0, 10) : [],
          sync_version: Math.max(1, Number(syncVersion) || 1),
        },
        { onConflict: 'owner_id' }
      );
      if (error) {
        res.status(500).json({ error: error.message });
        return;
      }
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to save user profile' });
    }
  });

  app.post('/api/supabase/theories/batch', requireFirebaseAuth, async (req: SupabaseAuthRequest, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase is not configured', code: 'SUPABASE_NOT_CONFIGURED' });
      return;
    }
    const uid = sanitizeId(req.firebaseUser!.uid);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    try {
      const count = await upsertInChunks(
        supabase,
        'theory_progress',
        items.map((item: any) => mapTheoryToRow(uid, item)),
        'owner_id,theory_id'
      );
      res.json({ ok: true, count });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Theory batch upsert failed' });
    }
  });

  app.post('/api/supabase/sessions/batch', requireFirebaseAuth, async (req: SupabaseAuthRequest, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase is not configured', code: 'SUPABASE_NOT_CONFIGURED' });
      return;
    }
    const uid = sanitizeId(req.firebaseUser!.uid);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    try {
      const count = await upsertInChunks(
        supabase,
        'study_sessions',
        items.map((item: any) => mapSessionToRow(uid, item)),
        'owner_id,session_id'
      );
      res.json({ ok: true, count });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Session batch upsert failed' });
    }
  });

  app.post('/api/supabase/calculations/batch', requireFirebaseAuth, async (req: SupabaseAuthRequest, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase is not configured', code: 'SUPABASE_NOT_CONFIGURED' });
      return;
    }
    const uid = sanitizeId(req.firebaseUser!.uid);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    try {
      const count = await upsertInChunks(
        supabase,
        'calculations',
        items.map((item: any) => mapCalcToRow(uid, item)),
        'owner_id,calc_id'
      );
      res.json({ ok: true, count });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Calculations batch upsert failed' });
    }
  });

  app.post('/api/supabase/anki/batch', requireFirebaseAuth, async (req: SupabaseAuthRequest, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase is not configured', code: 'SUPABASE_NOT_CONFIGURED' });
      return;
    }
    const uid = sanitizeId(req.firebaseUser!.uid);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    try {
      const count = await upsertInChunks(
        supabase,
        'anki_cards',
        items.map((item: any) => mapAnkiToRow(uid, item)),
        'owner_id,card_id'
      );
      res.json({ ok: true, count });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Anki batch upsert failed' });
    }
  });

  app.post('/api/supabase/milestones/batch', requireFirebaseAuth, async (req: SupabaseAuthRequest, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase is not configured', code: 'SUPABASE_NOT_CONFIGURED' });
      return;
    }
    const uid = sanitizeId(req.firebaseUser!.uid);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    try {
      const count = await upsertInChunks(
        supabase,
        'milestones',
        items.map((item: any) => mapMilestoneToRow(uid, item)),
        'owner_id,month_key'
      );
      res.json({ ok: true, count });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Milestones batch upsert failed' });
    }
  });

  app.post('/api/supabase/daily-menus/batch', requireFirebaseAuth, async (req: SupabaseAuthRequest, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase is not configured', code: 'SUPABASE_NOT_CONFIGURED' });
      return;
    }
    const uid = sanitizeId(req.firebaseUser!.uid);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    try {
      const count = await upsertInChunks(
        supabase,
        'daily_menus',
        items.map((item: any) => mapDailyMenuToRow(uid, item)),
        'owner_id,menu_key'
      );
      res.json({ ok: true, count });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Daily menus batch upsert failed' });
    }
  });

  // Bulk migration endpoint (pushes complete snapshot into all 7 Supabase tables in parallel)
  app.post('/api/supabase/migrate-bulk', requireFirebaseAuth, async (req: SupabaseAuthRequest, res: Response) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: 'Supabase is not configured', code: 'SUPABASE_NOT_CONFIGURED' });
      return;
    }

    const uid = sanitizeId(req.firebaseUser!.uid);
    const body = req.body || {};
    try {
      const profileUpsert = supabase.from('user_profiles').upsert(
        {
          owner_id: uid,
          email: String(body.email || req.firebaseUser?.email || `${uid}@google-user.local`).slice(0, 256),
          display_name: body.displayName ? String(body.displayName).slice(0, 128) : null,
          subjects: Array.isArray(body.subjects) ? body.subjects.slice(0, 10) : [],
          sync_version: Math.max(1, Number(body.syncVersion) || 1),
        },
        { onConflict: 'owner_id' }
      );

      const theories = Array.isArray(body.theories) ? body.theories : [];
      const sessions = Array.isArray(body.sessions) ? body.sessions : [];
      const calculations = Array.isArray(body.calculations) ? body.calculations : [];
      const ankiCards = Array.isArray(body.ankiCards) ? body.ankiCards : [];
      const milestones = Array.isArray(body.milestones) ? body.milestones : [];
      const dailyMenus = Array.isArray(body.dailyMenus) ? body.dailyMenus : [];

      const [
        profRes,
        theoriesCount,
        sessionsCount,
        calcsCount,
        ankiCount,
        milestonesCount,
        dailyCount,
      ] = await Promise.all([
        profileUpsert,
        upsertInChunks(
          supabase,
          'theory_progress',
          theories.map((t: any) => mapTheoryToRow(uid, t)),
          'owner_id,theory_id'
        ),
        upsertInChunks(
          supabase,
          'study_sessions',
          sessions.map((s: any) => mapSessionToRow(uid, s)),
          'owner_id,session_id'
        ),
        upsertInChunks(
          supabase,
          'calculations',
          calculations.map((c: any) => mapCalcToRow(uid, c)),
          'owner_id,calc_id'
        ),
        upsertInChunks(
          supabase,
          'anki_cards',
          ankiCards.map((a: any) => mapAnkiToRow(uid, a)),
          'owner_id,card_id'
        ),
        upsertInChunks(
          supabase,
          'milestones',
          milestones.map((m: any) => mapMilestoneToRow(uid, m)),
          'owner_id,month_key'
        ),
        upsertInChunks(
          supabase,
          'daily_menus',
          dailyMenus.map((d: any) => mapDailyMenuToRow(uid, d)),
          'owner_id,menu_key'
        ),
      ]);

      if (profRes.error) {
        throw new Error(`[user_profiles] ${profRes.error.message}`);
      }

      res.json({
        ok: true,
        counts: {
          user_profiles: 1,
          theory_progress: theoriesCount,
          study_sessions: sessionsCount,
          calculations: calcsCount,
          anki_cards: ankiCount,
          milestones: milestonesCount,
          daily_menus: dailyCount,
        },
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Bulk migration to Supabase failed' });
    }
  });
}
