import { createClient } from '@/lib/supabase/client';
import {
  exportLocalQTDataForSync,
  type CompletedDatesMap,
  type UnderlinesMap,
  type CompletionEntry,
  type UnderlineEntry,
  type QTNotePayload,
} from '@/lib/qtLocalStore';

const TABLE = 'qt_user_records';
const COLUMNS = 'record_key,payload,revision';
const PAGE_SIZE = 500;
const IMPORT_BATCH_SIZE = 50;

export const emptyNote: QTNotePayload = {
  verseNote: '',
  actionNote: '',
  prayerNote: '',
};

type Payload = QTNotePayload | CompletionEntry | UnderlineEntry | null;
export type CloudRow = {
  record_key: string;
  payload: Payload;
  revision: number;
};
export type RecordInput = { record_key: string; payload: Payload };
export type CloudRecords = {
  completions: CompletedDatesMap;
  underlines: UnderlinesMap;
  note: QTNotePayload;
  noteRevision: number | null;
};

export class QTNoteConflict extends Error {
  constructor() {
    super('QT note revision conflict');
    this.name = 'QTNoteConflict';
  }
}

export function readNotePayload(value: unknown): QTNotePayload {
  const p = value && typeof value === 'object' ? value as Partial<QTNotePayload> : {};
  return {
    verseNote: typeof p.verseNote === 'string' ? p.verseNote : '',
    actionNote: typeof p.actionNote === 'string' ? p.actionNote : '',
    prayerNote: typeof p.prayerNote === 'string' ? p.prayerNote : '',
  };
}

export function noteHasContent(value: QTNotePayload): boolean {
  // Retain intentionally typed spaces when saving; an empty note is a tombstone.
  return Boolean(value.verseNote || value.actionNote || value.prayerNote);
}

// Fetch active marks with keyset pagination; notes are fetched only for the viewed day.
// This avoids repeatedly transferring the text of the user's entire notebook.
async function readMarks(userId: string, prefix: 'completion' | 'underline') {
  const client = createClient();
  const result: CloudRow[] = [];
  let cursor: string | undefined;
  for (;;) {
    let query = client.from(TABLE).select(COLUMNS)
      .eq('user_id', userId)
      .like('record_key', prefix + ':%')
      .not('payload', 'is', null)
      .order('record_key', { ascending: true })
      .limit(PAGE_SIZE);
    if (cursor) query = query.gt('record_key', cursor);
    const { data, error } = await query.returns<CloudRow[]>();
    if (error) throw error;
    if (!data?.length) break;
    result.push(...data);
    cursor = data[data.length - 1].record_key;
  }
  return result;
}

export async function getCloudRecords(userId: string, date: string): Promise<CloudRecords> {
  const client = createClient();
  const [completedRows, underlineRows, noteResult] = await Promise.all([
    readMarks(userId, 'completion'),
    readMarks(userId, 'underline'),
    client.from(TABLE).select(COLUMNS)
      .eq('user_id', userId)
      .eq('record_key', 'note:' + date)
      .maybeSingle<CloudRow>(),
  ]);
  if (noteResult.error) throw noteResult.error;

  const completions: CompletedDatesMap = {};
  for (const row of completedRows) {
    const p = row.payload as CompletionEntry;
    completions[row.record_key.slice('completion:'.length)] = {
      completedAt: p.completedAt,
      source: p.source,
    };
  }
  const underlines: UnderlinesMap = {};
  for (const row of underlineRows) {
    const p = row.payload as UnderlineEntry;
    underlines[row.record_key.slice('underline:'.length)] = {
      color: 'gold',
      updatedAt: p.updatedAt,
    };
  }
  return {
    completions,
    underlines,
    note: readNotePayload(noteResult.data?.payload),
    noteRevision: noteResult.data?.revision ?? null,
  };
}

// A note is saved only if the DB revision still matches the revision originally edited.
export async function saveCloudNote(userId: string, date: string, note: QTNotePayload, expected: number | null) {
  const client = createClient();
  const record_key = 'note:' + date;
  const payload = noteHasContent(note) ? note : null;
  if (expected === null) {
    const { data, error } = await client.from(TABLE)
      .insert({ user_id: userId, record_key, payload })
      .select(COLUMNS).single<CloudRow>();
    if (error?.code === '23505') throw new QTNoteConflict();
    if (error || !data) throw error ?? new Error('No inserted note');
    return data;
  }
  const { data, error } = await client.from(TABLE)
    .update({ payload })
    .eq('user_id', userId)
    .eq('record_key', record_key)
    .eq('revision', expected)
    .select(COLUMNS).maybeSingle<CloudRow>();
  if (error) throw error;
  if (!data) throw new QTNoteConflict();
  return data;
}

// Marks are independent, so toggling one verse does not overwrite any other verse.
export async function saveCloudMarks(userId: string, inputs: RecordInput[]) {
  if (!inputs.length) return;
  const { error } = await createClient().from(TABLE).upsert(
    inputs.map(input => ({ ...input, user_id: userId })),
    { onConflict: 'user_id,record_key' },
  );
  if (error) throw error;
}

export function localImportRows(): RecordInput[] {
  const { notes, completions, underlines } = exportLocalQTDataForSync();
  return [
    ...Object.entries(notes).map(([date, payload]) => ({ record_key: 'note:' + date, payload })),
    ...Object.entries(completions).map(([date, payload]) => ({ record_key: 'completion:' + date, payload })),
    ...Object.entries(underlines).map(([verse, payload]) => ({ record_key: 'underline:' + verse, payload })),
  ];
}

// Idempotent import: existing rows, including cleared records (NULL tombstones),
// always win over anonymous device data. Never replace an existing cloud note.
export async function importCloudRecords(userId: string, rows: RecordInput[]) {
  let imported = 0;
  for (let offset = 0; offset < rows.length; offset += IMPORT_BATCH_SIZE) {
    const { data, error } = await createClient().from(TABLE)
      .upsert(rows.slice(offset, offset + IMPORT_BATCH_SIZE).map(row => ({ ...row, user_id: userId })),
        { onConflict: 'user_id,record_key', ignoreDuplicates: true })
      .select('record_key');
    if (error) throw error;
    imported += data?.length ?? 0;
  }
  return { imported, skipped: rows.length - imported };
}
