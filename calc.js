// Shared calculation helpers + default point types for نقطة ونور.

export const CURRENCY_DEFAULT = 'د.ع'

export const DEFAULT_TYPES = [
  { id: 'light', name: 'نقطة إنارة', price: 80, icon: 'bulb', order: 1, hidden: false },
  { id: 'switch', name: 'مفتاح إنارة', price: 60, icon: 'toggle', order: 2, hidden: false },
  { id: 'socket', name: 'مقبس عادي', price: 100, icon: 'plug', order: 3, hidden: false },
  { id: 'ac', name: 'نقطة مكيف', price: 350, icon: 'wind', order: 4, hidden: false },
  { id: 'heater', name: 'نقطة سخان', price: 300, icon: 'flame', order: 5, hidden: false },
  { id: 'pump', name: 'نقطة مضخة', price: 250, icon: 'droplet', order: 6, hidden: false },
  { id: 'data', name: 'نقطة تلفاز / إنترنت', price: 120, icon: 'tv', order: 7, hidden: false },
]

export function money(n, currency = CURRENCY_DEFAULT) {
  const v = Number(n) || 0
  const rounded = Math.round(v * 100) / 100
  return `${rounded.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${currency}`
}

export function plainNumber(n) {
  return (Number(n) || 0).toLocaleString('en-US')
}

// ── Per-house pricing ─────────────────────────────────────────────
// Every project (بيت) may carry its own price per point type in
// `project.prices = { [typeId]: price }`. A missing entry falls back to
// the owner's default price from the النواع screen, so old projects
// keep working with no data migration.

function overrideValue(overrides, typeId) {
  if (!overrides) return null
  const raw = overrides[typeId]
  if (raw === undefined || raw === null || raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** The price list to use for one project: defaults with that house's overrides applied. */
export function projectTypeMap(project, typeMap) {
  const overrides = project && project.prices && typeof project.prices === 'object' ? project.prices : null
  if (!overrides) return typeMap
  const out = {}
  let changed = false
  for (const [id, t] of Object.entries(typeMap || {})) {
    const price = overrideValue(overrides, id)
    if (price === null) out[id] = t
    else if (price === Number(t && t.price)) out[id] = t
    else {
      out[id] = { ...t, price }
      changed = true
    }
  }
  return changed ? out : typeMap
}

/** How many point types this project prices differently from the defaults. */
export function customPriceCount(project) {
  const overrides = project && project.prices && typeof project.prices === 'object' ? project.prices : null
  if (!overrides) return 0
  let n = 0
  for (const id of Object.keys(overrides)) {
    if (overrideValue(overrides, id) !== null) n += 1
  }
  return n
}

// One room → total point count, money value, and a per-line breakdown.
export function roomSummary(room, typeMap) {
  const points = room?.points || {}
  const extras = Array.isArray(room?.extras) ? room.extras : []
  let count = 0
  let value = 0
  const lines = []

  for (const [typeId, raw] of Object.entries(points)) {
    const qty = Math.max(0, Math.floor(Number(raw) || 0))
    if (qty <= 0) continue
    const t = typeMap?.[typeId]
    const price = Number(t?.price) || 0
    const lineValue = qty * price
    count += qty
    value += lineValue
    lines.push({ key: typeId, name: t?.name || 'نوع آخر', qty, price, value: lineValue, icon: t?.icon })
  }

  for (let i = 0; i < extras.length; i += 1) {
    const ex = extras[i] || {}
    const qty = Math.max(0, Math.floor(Number(ex.qty) || 0))
    if (qty <= 0) continue
    const price = Number(ex.price) || 0
    const lineValue = qty * price
    count += qty
    value += lineValue
    lines.push({ key: `extra:${i}`, name: ex.name || 'بند إضافي', qty, price, value: lineValue, icon: 'layers' })
  }

  return { count, value, lines }
}

// Many rooms → totals, per-type aggregation and one merged lines list.
// `resolveMap(room)` returns the price list that room's house uses.
export function roomsSummaryFor(rooms, resolveMap) {
  let count = 0
  let value = 0
  const byType = {}

  for (const room of rooms || []) {
    const s = roomSummary(room, resolveMap ? resolveMap(room) : undefined)
    count += s.count
    value += s.value
    for (const line of s.lines) {
      const key = line.key.startsWith('extra:') ? `name:${line.name}` : `type:${line.key}`
      if (!byType[key]) byType[key] = { name: line.name, icon: line.icon, qty: 0, value: 0 }
      byType[key].qty += line.qty
      byType[key].value += line.value
    }
  }

  const grouped = Object.values(byType).sort((a, b) => b.qty - a.qty)
  return { count, value, byType: grouped }
}

// One shared price list for every room (a single house, or a fallback list).
export function roomsSummary(rooms, typeMap) {
  return roomsSummaryFor(rooms, () => typeMap)
}

// ── Reading numbers typed in any form ────────────────────────────
// ٥ / ۵ / "1,200" / "200 د.ع" all resolve to the number the person meant,
// so a price typed with Arabic-Indic digits is never read as zero.
const DIGIT_MAP = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  '٫': '.', '٬': '', ',': '', ' ': '',
}

export function toNum(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0
  const s = String(raw ?? '').trim()
  if (!s) return 0
  let out = ''
  for (const ch of s) {
    if (DIGIT_MAP[ch] !== undefined) out += DIGIT_MAP[ch]
    else if (/[0-9.\-]/.test(ch)) out += ch
  }
  const n = Number(out)
  return Number.isFinite(n) ? n : 0
}

export function newId(prefix = 'id') {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

// ── The four phases a house goes through ─────────────────────────
export const PHASES = [
  { id: 'publish', name: 'النشر', hint: 'تحديد أماكن النقاط ورسم المسارات', icon: 'ruler' },
  { id: 'dig', name: 'الحفر', hint: 'حفر الجدران والأسقف', icon: 'hammer' },
  { id: 'wire', name: 'التسليك', hint: 'سحب الأسلاك وتمديد الأنابيب', icon: 'cable' },
  { id: 'finish', name: 'التشطيب', hint: 'تركيب المفاتيح والمقابس والإنارة', icon: 'sparkles' },
]

export const PHASE_META = {
  pending: { label: 'لم تبدأ' },
  active: { label: 'جارية' },
  done: { label: 'تمّت' },
}

const PHASE_ORDER = ['pending', 'active', 'done']

export function phaseStatus(project, phaseId) {
  const raw = project && project.phases ? project.phases[phaseId] : undefined
  return PHASE_ORDER.includes(raw) ? raw : 'pending'
}

export function nextPhaseStatus(current) {
  const i = PHASE_ORDER.indexOf(current)
  return PHASE_ORDER[(i + 1) % PHASE_ORDER.length]
}

export function phasesDone(project) {
  return PHASES.filter((p) => phaseStatus(project, p.id) === 'done').length
}

// ── What the house owner pays the electrician ────────────────────
export function paymentsOf(project) {
  const list = Array.isArray(project && project.payments) ? project.payments : []
  return list
    .map((p) => ({
      id: p && p.id ? p.id : '',
      amount: Math.max(0, toNum(p && p.amount)),
      date: (p && p.date) || '',
      phase: (p && p.phase) || '',
      note: (p && p.note) || '',
      // Delivery record of the WhatsApp notice sent for this payment.
      waStatus: (p && p.waStatus) || '',
      waError: (p && p.waError) || '',
    }))
    .filter((p) => p.amount > 0)
    .sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1))
}

export function paidTotal(project) {
  return paymentsOf(project).reduce((sum, p) => sum + p.amount, 0)
}

export function paidForPhase(project, phaseId) {
  return paymentsOf(project)
    .filter((p) => p.phase === phaseId)
    .reduce((sum, p) => sum + p.amount, 0)
}

// ── Client phone + WhatsApp notices ──────────────────────────────
// Stored as two fields so a local number typed the way people write it
// ("0612345678") can always be rebuilt into the international form wa.me needs.
export const DIAL_CODES = [{ code: '964', name: 'العراق' }]

export const DIAL_DEFAULT = '964'

export function digitsOf(raw) {
  return String(raw ?? '').replace(/[^\d]/g, '')
}

/** Local number + code → the international digits wa.me needs (no +, no 00). */
export function fullPhone(phone, code) {
  let p = digitsOf(phone)
  const c = digitsOf(code)
  if (!p) return ''
  if (p.startsWith('00')) p = p.slice(2)
  if (c && p.startsWith(c) && p.length > c.length + 5) return p
  p = p.replace(/^0+/, '')
  if (!c) return p
  return c + p
}

/** A readable form for the screen: +212 612 345 678 */
export function prettyPhone(phone, code) {
  const full = fullPhone(phone, code)
  if (!full) return ''
  const c = digitsOf(code)
  const rest = c && full.startsWith(c) ? full.slice(c.length) : full
  const grouped = rest.replace(/(\d{3})(?=\d)/g, '$1 ').trim()
  return c ? `+${c} ${grouped}` : grouped
}

export function prettyDate(iso) {
  const parts = String(iso || '').split('-')
  if (parts.length !== 3) return 'بدون تاريخ'
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

/**
 * The WhatsApp text for one payment: what was received, the running total,
 * what is still owed, and every earlier payment on the same house.
 */
export function receiptText({ project, contractAmount, payments, targetId, currency, receiver }) {
  const cur = currency || CURRENCY_DEFAULT
  const list = (Array.isArray(payments) ? payments : [])
    .map((p, i) => ({ ...p, _i: i }))
    .filter((p) => p && Number(p.amount) > 0)
    .sort((a, b) => (a.date === b.date ? a._i - b._i : a.date < b.date ? -1 : 1))
  if (list.length === 0) return ''

  let idx = list.findIndex((p) => p.id && p.id === targetId)
  if (idx < 0) idx = list.length - 1
  const target = list[idx]
  const paidSoFar = list.slice(0, idx + 1).reduce((sum, p) => sum + Number(p.amount), 0)
  const contract = Math.max(0, Number(contractAmount) || 0)
  const remaining = Math.max(0, contract - paidSoFar)
  const phase = PHASES.find((x) => x.id === target.phase)

  const lines = []
  lines.push(`إشعار دفعة${project?.name ? ` — ${project.name}` : ''}`)
  if (project?.client) lines.push(`صاحب البيت: ${project.client}`)
  lines.push(`التاريخ: ${prettyDate(target.date)}`)
  lines.push(`المبلغ المستلم: ${money(target.amount, cur)}`)
  if (phase) lines.push(`المرحلة: ${phase.name}`)
  if (target.note) lines.push(`ملاحظة: ${target.note}`)
  if (receiver) lines.push(`المستلم: ${receiver}`)

  lines.push('')
  lines.push(`المدفوع حتى الآن: ${money(paidSoFar, cur)}`)
  if (contract > 0) {
    lines.push(`قيمة الحساب: ${money(contract, cur)}`)
    lines.push(`المتبقي: ${money(remaining, cur)}`)
  }

  const prev = list.slice(0, idx)
  if (prev.length > 0) {
    lines.push('')
    lines.push('الدفعات السابقة:')
    for (const p of prev) {
      const ph = PHASES.find((x) => x.id === p.phase)
      lines.push(`- ${prettyDate(p.date)} · ${money(p.amount, cur)}${ph ? ` · ${ph.name}` : ''}`)
    }
  }
  return lines.join('\n')
}

// Why a WhatsApp notice did not go out — said in the owner's language.
export function waErrorText(code) {
  switch (code) {
    case 'NO_CONNECTION':
      return 'واتساب غير مربوط بعد — أكمل ربط رقم واتساب أعمالك أولاً.'
    case 'WINDOW_CLOSED':
      return 'لم تُسلَّم: واتساب يسمح برسالة حرة فقط خلال 24 ساعة من آخر رسالة أرسلها العميل إلى رقمك. اطلب منه إرسال «مرحبا» أو استخدم قالباً معتمداً.'
    case 'TEMPLATE_NOT_ALLOWED':
      return 'لم يُسمح بإرسال قالب لهذا الرقم — أرسل رسالة عادية إليه أولاً لفتحه.'
    case 'TEMPLATE_UNAVAILABLE':
      return 'القالب غير متاح أو غير معتمد عند مزوّد واتساب.'
    case 'BAD_RECIPIENT':
      return 'رقم العميل غير صالح، أو أنه نفس رقم واتساب أعمالك.'
    case 'ACCOUNT_LIMITED':
      return 'حساب واتساب أعمالك غير مكتمل التفعيل عند المزوّد.'
    case 'QUOTA_EXCEEDED':
      return 'تجاوزت حد الرسائل اليومي على واتساب.'
    case 'RATE_LIMITED':
      return 'الإرسال محدود الآن — أعد المحاولة بعد قليل.'
    default:
      return 'تعذّر إرسال الرسالة على واتساب.'
  }
}

// ── قائمة الأدوات التي يشتريها صاحب البيت ────────────────────────
// Stored on the house as project.materials = [{ id, room, name, qty, note, bought }].
// The electrician records what each room needs; the list goes to the
// house owner on WhatsApp so nothing is forgotten at the market.

export const MATERIAL_ROOMS = [
  'غرفة',
  'صالة',
  'بيتونة',
  'استقبال',
  'حمام',
  'طرمة حمام خارجي',
  'مطبخ',
  'ممر',
  'سطح',
  'خارجي',
]

export const MATERIAL_SUGGESTIONS = [
  'سلك 2.5 مم',
  'سلك 4 مم',
  'أنبوب',
  'علبة توزيع',
  'مقبس',
  'مفتاح',
  'لمبة LED',
  'قاطع (برايكر)',
  'شريط لاصق',
  'كابل تأريض',
]

export function todayISO() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function materialsOf(project) {
  const list = Array.isArray(project && project.materials) ? project.materials : []
  return list
    .map((m) => ({
      id: (m && m.id) || '',
      room: ((m && m.room) || '').trim(),
      name: ((m && m.name) || '').trim(),
      qty: Math.max(1, Math.floor(toNum(m && m.qty)) || 1),
      note: (m && m.note) || '',
      bought: !!(m && m.bought),
    }))
    .filter((m) => m.name)
}

/** The WhatsApp text for the shopping list, grouped by room. */
export function materialsText({ project, materials, includeBought = false }) {
  const list = (Array.isArray(materials) ? materials : []).filter(
    (m) => m && m.name && (includeBought || !m.bought)
  )
  if (list.length === 0) return ''

  const order = []
  const map = new Map()
  for (const m of list) {
    const room = m.room || 'بدون غرفة'
    if (!map.has(room)) {
      map.set(room, [])
      order.push(room)
    }
    map.get(room).push(m)
  }

  const lines = []
  lines.push(`قائمة الأدوات${project && project.name ? ` — ${project.name}` : ''}`)
  if (project && project.client) lines.push(`صاحب البيت: ${project.client}`)
  lines.push(`التاريخ: ${prettyDate(todayISO())}`)
  lines.push('')
  for (const room of order) {
    lines.push(`${room}:`)
    for (const m of map.get(room)) {
      lines.push(`- ${m.name}${m.qty > 1 ? ` × ${m.qty}` : ''}${m.note ? ` — ${m.note}` : ''}`)
    }
    lines.push('')
  }
  lines.push(`المجموع: ${list.length} أداة`)
  if (!includeBought) lines.push('(الأدوات المشتراة لا تظهر في هذه القائمة)')
  return lines.join('\n').trim()
}

// ── قائمة التجهيز لكل مرحلة ──────────────────────────────────────
// Every phase carries its own shopping list for the house owner. Stored on
// the house as project.phaseSetup = { publish: [{ id, name, done }], … }.
// A phase with nothing saved yet shows its default list, so the النشر list
// is ready out of the box while the other phases can be filled later.

export const PHASE_SETUP = {
  publish: [
    'جكشن 3 واط',
    'جكشن 6 واط',
    'جكشن 12 واط',
    'جكشن مروحه',
    'ربطة بوري كهرباء',
    'بوري كهرباء',
    'توصالة بوري كهرباء',
    'كب بوري كهرباء',
    'ترانجت',
    'حامل كيبل 25 ملم',
    'لاسق شفاف عريض',
    'فوم علبة صغيرة',
    'فوم علبة دبل',
    'بوري 3 انج 1 متر',
    'بوري 4 انج 1 متر',
    'بوري 2 انج 1 متر',
    'مساكة بوري 3 انج',
    'مساكة بوري 4 انج',
    'مسطرة لد بروفايل',
    'توصالة لد بروفايل',
    'توصالة زاوية 90 لد بروفايل',
  ],
  dig: ['بوري كهرباء', 'ربطة بوري', 'توصالة بوري كهرباء', 'جكنت بوري كهرباء', 'جكشن رباعي', 'جكشن اج', 'بوكس احادي عميق', 'بوكس ثنائي عميق', 'بوكس ثلاثي عميق', 'بوكس رباعي عميق', 'شريط لاسق عريض', 'حامل كيبل 25 mm', 'بورد كامرات', 'سيركت عدد جوزه', 'بنل بلاستك', 'بوري 4 انج', 'بوري 3 انج', 'بوري 2 انج', 'توصالة 4 انج', 'توصالة 3 انج', 'توصالة 2 انج', 'عكس 4 انج'],
  wire: [],
  finish: [],
}

/** Built-in lines that were removed from the lists — a list saved by an older
 *  version still holds them, so they are dropped when it is read. */
export const RETIRED_SETUP_NAMES = ['ربطة البوري', 'ربطه البوري']

/** أغراض تُكتب بمقاسها اليدوي (عرض × طول) — لا حجم ثابت لها لأنها تختلف من بيت لبيت. */
export const SIZED_SETUP_NAMES = ['بنل بلاستك']

/** أغراض تُقاس بالمتر (البوري) — يكتب الكهربائي طوله بالمتر لكل بيت. */
export const METER_SETUP_NAMES = ['بوري 4 انج', 'بوري 3 انج', 'بوري 2 انج']

function cleanSetupName(name) {
  return String(name || '')
    .replace(/ة/g, 'ه')
    .replace(/انش/g, 'انج')
    .replace(/انچ/g, 'انج')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\s+/g, ' ')
    .trim()
}

/** Does this item need the two manual size numbers? */
export function setupNeedsSize(name) {
  const clean = cleanSetupName(name)
  return SIZED_SETUP_NAMES.some((n) => cleanSetupName(n) === clean)
}

/** Does this item need a length in metres? */
export function setupNeedsMeters(name) {
  const clean = cleanSetupName(name)
  return METER_SETUP_NAMES.some((n) => cleanSetupName(n) === clean)
}

/** "12 متر" of one line, or '' when nothing is typed yet. */
export function setupMetersLabel(it) {
  const m = toNum(it && it.m)
  if (!m) return ''
  return `${m} متر`
}

/** "عرض × طول" of one line, or '' when nothing is typed yet. */
export function setupSizeLabel(it) {
  const num = (v) => (v === '' || v === undefined || v === null ? 0 : toNum(v))
  const w = num(it && it.w)
  const h = num(it && it.h)
  if (!w && !h) return ''
  return `${w || '؟'} × ${h || '؟'}`
}

function isRetiredSetupName(name) {
  const clean = String(name || '')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
  return RETIRED_SETUP_NAMES.some(
    (n) => n.replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim() === clean
  )
}

export const PHASE_SETUP_HINT = {
  publish: 'أغراض النشر التي يشتريها صاحب البيت',
  dig: 'أغراض الحفر — أضفها من هنا',
  wire: 'أغراض التسليك — أضفها من هنا',
  finish: 'أغراض التشطيب التي يشتريها صاحب البيت',
}

/** Every phase carries a preparation list — النشر comes pre-filled, the
 *  others are filled by the electrician as he goes. */
export const PHASES_WITH_SETUP = ['publish', 'dig', 'wire', 'finish']

export function hasSetupList(phaseId) {
  return PHASES_WITH_SETUP.includes(phaseId)
}

/** Was this line part of the built-in list of the phase (not typed by the person)? */
export function isDefaultSetupName(phaseId, name) {
  const list = PHASE_SETUP[phaseId] || []
  return list.includes(String(name || '').trim())
}

/** The preparation list of one phase on one house.
 *  Every line carries a quantity the electrician types himself — like the
 *  point counters — so a quantity of 0 means "not needed". Lines an older version saved
 *  without a quantity keep showing as needed when they were marked bought. */
export function phaseSetupOf(project, phaseId) {
  if (!hasSetupList(phaseId)) return []
  const store = project && project.phaseSetup && typeof project.phaseSetup === 'object' ? project.phaseSetup : {}
  const saved = Array.isArray(store[phaseId]) ? store[phaseId] : null
  const raw = saved || (PHASE_SETUP[phaseId] || []).map((name, i) => ({ id: `d${i}`, name, qty: 0, done: false }))
  return raw
    .map((it, i) => {
      const hasQty = it && it.qty !== undefined && it.qty !== null && it.qty !== ''
      const qty = hasQty ? Math.max(0, Math.floor(toNum(it.qty))) : (it && it.done ? 1 : 0)
      const size = (v) => (v === undefined || v === null ? '' : v)
      return {
        id: (it && it.id) || `i${i}`,
        name: String((it && it.name) || '').trim(),
        qty,
        done: !!(it && it.done),
        // Manual size of the items that have no fixed size (بنل بلاستك…).
        w: size(it && it.w),
        h: size(it && it.h),
        // Length in metres of the items sold by the metre (البوري).
        m: size(it && it.m),
      }
    })
    .filter((it) => it.name)
    .filter((it) => !isRetiredSetupName(it.name))
}

/** How many lines of a phase list are wanted, how many bought, and total pieces. */
export function phaseSetupCounts(project, phaseId) {
  if (!hasSetupList(phaseId)) return { total: 0, done: 0, pieces: 0 }
  const list = phaseSetupOf(project, phaseId).filter((it) => it.qty > 0)
  return {
    total: list.length,
    done: list.filter((it) => it.done).length,
    pieces: list.reduce((n, it) => n + it.qty, 0),
  }
}

/** The WhatsApp text for one phase's preparation list — what the house owner
 *  should buy. Only the requested lines (quantity above zero) are listed,
 *  unless the already-bought ones are asked for too. */
export function phaseSetupText({ project, phaseId, items, includeBought = false }) {
  const phase = PHASES.find((p) => p.id === phaseId)
  const list = (Array.isArray(items) ? items : []).filter(
    (it) => it && it.name && it.qty > 0 && (includeBought || !it.done)
  )
  if (list.length === 0) return ''

  const lines = []
  lines.push(
    `قائمة تجهيز${phase ? ` مرحلة ${phase.name}` : ''}${project && project.name ? ` — ${project.name}` : ''}`
  )
  if (project && project.client) lines.push(`صاحب البيت: ${project.client}`)
  lines.push(`التاريخ: ${prettyDate(todayISO())}`)
  lines.push('')
  for (const it of list) {
    const size = setupSizeLabel(it)
    const meters = setupMetersLabel(it)
    lines.push(
      `- ${it.name}${size ? ` (${size})` : ''}${meters ? ` — ${meters}` : ''} × ${it.qty}${includeBought && it.done ? ' (تم شراؤه)' : ''}`
    )
  }
  const pieces = list.reduce((n, it) => n + it.qty, 0)
  lines.push('')
  lines.push(`المجموع: ${list.length} غرضاً · ${pieces} قطعة`)
  return lines.join('\n').trim()
}

/** Pending preparation items across the whole house (a small badge number). */
export function phaseSetupPending(project) {
  return PHASES.filter((p) => hasSetupList(p.id)).reduce((n, p) => {
    const c = phaseSetupCounts(project, p.id)
    return n + Math.max(0, c.total - c.done)
  }, 0)
}

// A house is either priced by counted points or by one agreed lump sum.
export function projectMode(project) {
  return project && project.mode === 'lump' ? 'lump' : 'points'
}

export function projectMoney(project, pointsValue) {
  const mode = projectMode(project)
  const lump = Math.max(0, toNum(project && project.lumpAmount))
  const points = Math.max(0, Number(pointsValue) || 0)
  const amount = mode === 'lump' ? lump : points
  const paid = paidTotal(project)
  const remaining = Math.max(0, amount - paid)
  const pct = amount > 0 ? Math.min(100, (paid / amount) * 100) : 0
  return { mode, amount, paid, remaining, pct, over: paid > amount, points }
}
