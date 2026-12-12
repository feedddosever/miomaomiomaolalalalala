import { supabase } from './supabaseClient'

// ---- daily_content: the planned calendar (quests + bonus per date) ----

export async function getDailyContent(date) {
  const { data, error } = await supabase
    .from('daily_content')
    .select('*')
    .eq('date', date)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getAllDailyContent() {
  const { data, error } = await supabase
    .from('daily_content')
    .select('*')
    .order('date', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function upsertDailyContent(entry) {
  const { data, error } = await supabase
    .from('daily_content')
    .upsert(entry, { onConflict: 'date' })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteDailyContent(date) {
  const { error } = await supabase.from('daily_content').delete().eq('date', date)
  if (error) throw error
}

// How far back to look for a chest you never got round to opening. Older
// than this and it's history, not a chest that's still waiting.
const MISSED_DAY_LOOKBACK = 30

/**
 * Planned days before `today` whose chest was never opened, newest
 * first. Only the most recent MISSED_DAY_LOOKBACK planned days are
 * considered.
 */
export async function getUnopenedDays(today) {
  const { data: planned, error } = await supabase
    .from('daily_content')
    .select('*')
    .lt('date', today)
    .order('date', { ascending: false })
    .limit(MISSED_DAY_LOOKBACK)
  if (error) throw error
  if (!planned?.length) return []

  const { data: collected, error: collectedError } = await supabase
    .from('collected_treasures')
    .select('date')
    .in('date', planned.map((row) => row.date))
  if (collectedError) throw collectedError

  const opened = new Set((collected ?? []).map((row) => row.date))
  return planned.filter((row) => !opened.has(row.date))
}

/**
 * The most recent planned day before `today` that was never opened, or
 * null. Lets a day you missed still be collected instead of being
 * stranded in the calendar forever.
 */
export async function getMissedDay(today) {
  const unopened = await getUnopenedDays(today)
  return unopened[0] ?? null
}

// ---- mio_note: a note Mio brings to the top of the page ----

/**
 * The note Mio is carrying, if one is switched on: { message, phone }, or
 * null when there's none. Visitors can only read the table; the note is
 * switched on and off in the database itself.
 */
export async function getMioNote() {
  const { data, error } = await supabase
    .from('mio_note')
    .select('message, phone')
    .eq('active', true)
    .maybeSingle()
  if (error) throw error
  return data?.message ? data : null
}

// ---- collected_treasures: what's actually been opened + saved ----

export async function getCollectedTreasure(date) {
  const { data, error } = await supabase
    .from('collected_treasures')
    .select('*')
    .eq('date', date)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getAllCollectedTreasures() {
  const { data, error } = await supabase
    .from('collected_treasures')
    .select('*')
    .order('date', { ascending: false })
  if (error) throw error
  return data ?? []
}

/**
 * A treasure's quests as {text, done} objects, whatever the row holds.
 * The app always writes that shape, but a row hand-edited in the Supabase
 * dashboard can hold bare strings, or null in place of the list. Reading
 * through this keeps one odd row from crashing a whole page -- or, worse,
 * from being "ticked" by spreading a string into an object and saving it.
 */
export function normalizeQuests(quests) {
  if (!Array.isArray(quests)) return []
  return quests.map((q) =>
    typeof q === 'string'
      ? { text: q, done: false }
      : { ...q, text: typeof q?.text === 'string' ? q.text : '', done: q?.done === true }
  )
}

// daily_content.quests holds plain strings, but a row hand-edited in the
// Supabase dashboard could already hold {text, done} objects. Accept both
// rather than writing a treasure whose text is an object.
function toQuestRows(quests) {
  return (quests ?? []).map((q) =>
    typeof q === 'string'
      ? { text: q, done: false }
      : { text: q?.text ?? String(q), done: Boolean(q?.done) }
  )
}

/**
 * The most recent treasure opened during the local day given by
 * [start, end), whatever date it was planned for. Keeps a missed chest
 * you opened today on the Today screen instead of having it vanish on
 * the next reload once it no longer counts as "missed".
 */
export async function getTreasureOpenedToday({ start, end }) {
  const { data, error } = await supabase
    .from('collected_treasures')
    .select('*')
    .gte('opened_at', start)
    .lt('opened_at', end)
    .order('opened_at', { ascending: false })
    .limit(1)
  if (error) throw error
  return data?.[0] ?? null
}

export async function collectTreasure({ date, quests, bonus_type, bonus }) {
  const { data, error } = await supabase
    .from('collected_treasures')
    .insert({
      date,
      quests: toQuestRows(quests),
      bonus_type,
      bonus,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateCollectedQuests(date, quests) {
  const { error } = await supabase
    .from('collected_treasures')
    .update({ quests })
    .eq('date', date)
  if (error) throw error
}
