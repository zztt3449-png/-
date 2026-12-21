import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Zap, MoreVertical, ChevronLeft, ShieldCheck, Trash2, MapPin, Users, Grid3x3, Package, Coins, MessageCircle } from 'lucide-react'
import { useAppData, ensureSignedIn } from '../hooks/useAppData'
import {
  roomSummary,
  roomsSummaryFor,
  projectTypeMap,
  projectMoney,
  projectMode,
  PHASES,
  phaseStatus,
  toNum,
  money,
  plainNumber,
  digitsOf,
  DIAL_DEFAULT,
} from '../hooks/calc'
import { db } from '../lib/db'
import Modal from '../components/Modal'
import Field from '../components/Field'
import AccountButton from '../components/AccountButton'
import PhoneField from '../components/PhoneField'
import { showToast } from '../components/Toast'

const EMPTY_FORM = {
  name: '',
  client: '',
  phone: '',
  phoneCode: DIAL_DEFAULT,
  address: '',
  notes: '',
  mode: 'points',
  lumpAmount: '',
}

export default function Projects() {
  const { projects, rooms, typeMap, currency, user, dialCode, waNumber } = useAppData()
  const navigate = useNavigate()

  const [form, setForm] = useState(null)
  const [step, setStep] = useState('mode')
  const [saving, setSaving] = useState(false)
  const [menuFor, setMenuFor] = useState(null)
  const [signingIn, setSigningIn] = useState(false)

  // Every house may price its points differently — resolve each project's list once.
  const mapByProject = useMemo(() => {
    const map = {}
    for (const project of projects) map[project.id] = projectTypeMap(project, typeMap)
    return map
  }, [projects, typeMap])

  const totals = useMemo(
    () => roomsSummaryFor(rooms, (room) => mapByProject[room.projectId] || typeMap),
    [rooms, mapByProject, typeMap]
  )

  const perProject = useMemo(() => {
    const map = {}
    for (const room of rooms) {
      const s = roomSummary(room, mapByProject[room.projectId] || typeMap)
      const entry = map[room.projectId] || (map[room.projectId] = { rooms: 0, count: 0, value: 0 })
      entry.rooms += 1
      entry.count += s.count
      entry.value += s.value
    }
    return map
  }, [rooms, mapByProject, typeMap])


  // Contract value of each house (points value, or the agreed lump sum) + collected money.
  const moneyTotals = useMemo(() => {
    let contract = 0
    let paid = 0
    for (const project of projects) {
      const m = projectMoney(project, perProject[project.id]?.value || 0)
      contract += m.amount
      paid += m.paid
    }
    return { contract, paid, remaining: Math.max(0, contract - paid) }
  }, [projects, perProject])

  async function startCreate() {
    const ok = await ensureSignedIn()
    if (!ok) {
      showToast('سجّل الدخول أولاً حتى تُحفظ مشاريعك', 'error')
      return
    }
    setStep('mode')
    setForm({ ...EMPTY_FORM, phoneCode: dialCode || DIAL_DEFAULT })
  }

  async function handleSignIn() {
    setSigningIn(true)
    try {
      await ensureSignedIn()
    } finally {
      setSigningIn(false)
    }
  }

  async function createProject() {
    if (!form || !form.name.trim()) {
      showToast('اكتب اسم المشروع أولاً', 'error')
      return
    }
    const lump = toNum(form.lumpAmount)
    if (form.mode === 'lump' && lump <= 0) {
      showToast('اكتب المبلغ المقطوع المتفق عليه', 'error')
      return
    }
    setSaving(true)
    try {
      const row = await db.insert('projects', {
        name: form.name.trim(),
        client: form.client.trim(),
        phone: digitsOf(form.phone),
        phoneCode: form.phoneCode || DIAL_DEFAULT,
        address: form.address.trim(),
        notes: form.notes.trim(),
        mode: form.mode === 'lump' ? 'lump' : 'points',
        lumpAmount: form.mode === 'lump' ? Math.round(lump * 100) / 100 : 0,
        phases: {},
        payments: [],
      })
      // Remember the country code for the next house.
      db.upsert('prefs', { currency, dialCode: form.phoneCode || DIAL_DEFAULT }, 'app').catch(() => {})
      setForm(null)
      if (row?.id) navigate(`/project/${row.id}`)
    } catch {
      showToast('تعذّر إنشاء المشروع — تحقّق من الاتصال', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function deleteProject(project) {
    try {
      const own = rooms.filter((r) => r.projectId === project.id)
      for (const room of own) {
        await db.delete('rooms', room.id)
      }
      await db.delete('projects', project.id)
      setMenuFor(null)
      showToast('تم حذف المشروع')
    } catch {
      showToast('تعذّر حذف المشروع', 'error')
    }
  }

  return (
    <div className="pb-28 md:pb-12">
      <div className="sticky top-0 z-30 border-b border-[#10243A]/[0.07] bg-[#F7F4EC]/88 backdrop-blur-md pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#10243A] shadow-sm">
              <Zap size={19} className="text-[#F2A626]" fill="#F2A626" />
            </div>
            <div>
              <div className="font-display text-base leading-none text-[#10243A]">نقطة ونور</div>
              <div className="mt-1 text-[11px] text-[#6B7B88]">دفتر نقاط الكهرباء</div>
            </div>
          </div>
          <AccountButton user={user} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 pt-4 md:px-8 md:pt-6">
        {/* Hero totals */}
        <section className="rise relative overflow-hidden rounded-[28px] bg-[#10243A] p-5 text-white md:p-7">
          <div className="blueprint pointer-events-none absolute inset-0 opacity-70" />
          <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-[#F2A626]/25 blur-3xl" />
          <div className="relative">
            <div className="text-[11px] font-semibold tracking-wide text-white/55">مجموع النقاط</div>
            <div className="mt-1 flex items-end gap-2">
              <span className="font-display text-5xl leading-none text-[#F2A626] tnum md:text-6xl">
                {plainNumber(totals.count)}
              </span>
              <span className="mb-1 text-sm text-white/55">نقطة</span>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
              <div>
                <div className="text-[11px] text-white/50">المتفق عليه</div>
                <div className="mt-1 truncate font-display text-sm text-white tnum md:text-base">
                  {Number(moneyTotals.contract).toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-white/40">{currency}</div>
              </div>
              <div className="border-r border-white/10 pr-3">
                <div className="text-[11px] text-white/50">المحصّل</div>
                <div className="mt-1 truncate font-display text-sm tnum text-[#8FD8B8] md:text-base">
                  {Number(moneyTotals.paid).toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-white/40">{currency}</div>
              </div>
              <div className="border-r border-white/10 pr-3">
                <div className="text-[11px] text-white/50">المتبقي لك</div>
                <div className="mt-1 truncate font-display text-sm tnum text-[#F2A626] md:text-base">
                  {Number(moneyTotals.remaining).toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-white/40">{currency}</div>
              </div>
            </div>
          </div>
        </section>

        {!user ? (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#F2A626]/40 bg-[#FDF3E1] p-4">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-[#B8791A]" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#10243A]">احفظ أعمالك على كل أجهزتك</div>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7B88]">
                سجّل الدخول مرة واحدة حتى لا تضيع مشاريعك إذا غيّرت الهاتف أو مسحت بيانات المتصفح.
              </p>
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="btn-amber mt-3 !px-4 !py-2 text-xs"
              >
                {signingIn ? 'جارٍ الدخول…' : 'تسجيل الدخول'}
              </button>
            </div>
          </div>
        ) : null}

        {!waNumber ? (
          <div className="mt-3 flex items-start gap-3 rounded-2xl border border-[#257355]/25 bg-[#2F8F6B]/[0.07] p-4">
            <MessageCircle size={20} className="mt-0.5 shrink-0 text-[#257355]" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#10243A]">لا تُرسل رسائل الدفعات تلقائياً بعد</div>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7B88]">
                أدخل رقم واتساب أعمالك مرة واحدة وأكّده، فيصل إشعار كل دفعة إلى صاحب البيت من رقمك
                دون أن ترسله بنفسك.
              </p>
              <button
                type="button"
                onClick={() => navigate('/types')}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#257355] px-4 py-2 text-xs font-bold text-white transition active:scale-95"
              >
                <MessageCircle size={14} /> إدخال رقم واتساب
              </button>
            </div>
          </div>
        ) : null}

        <div className="mb-3 mt-6 flex items-center justify-between">
          <h2 className="font-display text-base text-[#10243A]">مشاريعي</h2>
          <span className="text-xs font-semibold text-[#6B7B88] tnum">{plainNumber(projects.length)}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <button
            type="button"
            onClick={startCreate}
            className="group flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-[#10243A]/[0.15] bg-white/40 px-4 py-5 text-[#10243A] transition hover:border-[#F2A626] hover:bg-[#FDF3E1]/60 active:scale-[0.99]"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#F2A626] text-[#10243A] shadow-sm">
              <Plus size={20} strokeWidth={2.6} />
            </span>
            <span className="text-sm font-bold">مشروع جديد</span>
          </button>

          {projects.map((project, index) => {
            const stats = perProject[project.id] || { rooms: 0, count: 0, value: 0 }
            const mode = projectMode(project)
            const cash = projectMoney(project, stats.value)
            const donePhases = PHASES.filter((ph) => phaseStatus(project, ph.id) === 'done').length
            return (
              <div
                key={project.id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/project/${project.id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/project/${project.id}`)
                }}
                style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
                className="rise card group relative cursor-pointer p-4 transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-base text-[#10243A]">{project.name}</span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                          mode === 'lump'
                            ? 'bg-[#2F8F6B]/12 text-[#257355]'
                            : 'bg-[#10243A]/[0.06] text-[#5A6B78]'
                        }`}
                      >
                        {mode === 'lump' ? 'مقطوعة' : 'نقاط'}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6B7B88]">
                      {project.client ? (
                        <span className="inline-flex items-center gap-1">
                          <Users size={11} /> {project.client}
                        </span>
                      ) : null}
                      {project.address ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={11} /> {project.address}
                        </span>
                      ) : null}
                      {!project.client && !project.address ? <span>بدون تفاصيل</span> : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="خيارات المشروع"
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuFor(project)
                    }}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#94A3AF] transition hover:bg-[#10243A]/[0.06] hover:text-[#10243A]"
                  >
                    <MoreVertical size={17} />
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-[#F7F4EC]/80 p-2.5">
                  <div className="text-center">
                    <div className="font-display text-base text-[#10243A] tnum">{plainNumber(stats.count)}</div>
                    <div className="text-[10px] text-[#6B7B88]">نقطة</div>
                  </div>
                  <div className="border-x border-[#10243A]/[0.08] text-center">
                    <div className="font-display text-base text-[#10243A] tnum">{plainNumber(stats.rooms)}</div>
                    <div className="text-[10px] text-[#6B7B88]">غرفة</div>
                  </div>
                  <div className="text-center">
                    <div className="truncate font-display text-base text-[#B8791A] tnum">
                      {Number(cash.amount).toLocaleString('en-US')}
                    </div>
                    <div className="text-[10px] text-[#6B7B88]">{currency}</div>
                  </div>
                </div>

                <div className="mt-3 flex gap-1">
                  {PHASES.map((ph) => {
                    const st = phaseStatus(project, ph.id)
                    return (
                      <span
                        key={ph.id}
                        title={`${ph.name} · ${st === 'done' ? 'تمّت' : st === 'active' ? 'جارية' : 'لم تبدأ'}`}
                        className={`h-1.5 flex-1 rounded-full transition ${
                          st === 'done'
                            ? 'bg-[#2F8F6B]'
                            : st === 'active'
                              ? 'bg-[#F2A626]'
                              : 'bg-[#10243A]/[0.08]'
                        }`}
                      />
                    )
                  })}
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-[#94A3AF]">
                  <span className="truncate tnum">
                    {cash.paid > 0
                      ? `متبقٍ ${money(cash.remaining, currency)}`
                      : money(cash.amount, currency)}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 transition group-hover:text-[#10243A]">
                    {donePhases}/4 مراحل <ChevronLeft size={14} />
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {projects.length === 0 ? (
          <p className="mx-auto mt-6 max-w-md text-center text-xs leading-relaxed text-[#94A3AF]">
            ابدأ بمشروع واحد: أضف الغرف ثم احسب نقاط كل غرفة — والمجموع يُحسب تلقائياً.
          </p>
        ) : null}
      </div>

      <Modal
        open={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.name || 'المشروع'}
        subtitle="خيارات المشروع"
      >
        <button
          type="button"
          onClick={() => {
            const target = menuFor
            setMenuFor(null)
            if (target) navigate(`/project/${target.id}`)
          }}
          className="btn-ghost mb-2 w-full"
        >
          فتح المشروع
        </button>
        <button
          type="button"
          onClick={() => menuFor && deleteProject(menuFor)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C2503F]/25 bg-[#FDF0EE] px-4 py-3 text-sm font-semibold text-[#C2503F] transition hover:bg-[#FBE3DF]"
        >
          <Trash2 size={16} /> حذف المشروع وكل غرفه
        </button>
        <p className="mt-3 text-center text-[11px] text-[#94A3AF]">لا يمكن التراجع عن الحذف.</p>
      </Modal>

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={step === 'mode' ? 'كيف تحسب هذا البيت؟' : 'مشروع جديد'}
        subtitle={
          step === 'mode'
            ? 'اختر طريقة الحساب — يمكنك تغييرها لاحقاً من بيانات المشروع'
            : form?.mode === 'lump'
              ? 'مقطوعة — اكتب المبلغ المتفق عليه'
              : 'بالنقاط — تجمع نقاط الغرف ثم تُسعّر'
        }
        footer={
          step === 'mode' ? null : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('mode')}
                className="btn-ghost shrink-0 !px-4"
              >
                رجوع
              </button>
              <button type="button" onClick={createProject} disabled={saving} className="btn-primary flex-1">
                {saving ? 'جارٍ الإنشاء…' : 'إنشاء المشروع'}
              </button>
            </div>
          )
        }
      >
        {form && step === 'mode' ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setForm({ ...form, mode: 'points' })
                setStep('info')
              }}
              className="flex w-full items-center gap-3 rounded-2xl border border-[#10243A]/[0.1] bg-white p-3.5 text-right transition hover:border-[#F2A626] hover:bg-[#FDF3E1]/50 active:scale-[0.99]"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#F2A626]/18 text-[#B8791A]">
                <Grid3x3 size={22} strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm text-[#10243A]">حساب النقاط</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-[#6B7B88]">
                  تعدّ نقاط كل غرفة، والسعر لكل نوع نقطة — المبلغ يُحسب وحده.
                </span>
              </span>
              <ChevronLeft size={17} className="shrink-0 text-[#C3CCD4]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setForm({ ...form, mode: 'lump' })
                setStep('info')
              }}
              className="flex w-full items-center gap-3 rounded-2xl border border-[#10243A]/[0.1] bg-white p-3.5 text-right transition hover:border-[#2F8F6B] hover:bg-[#2F8F6B]/[0.04] active:scale-[0.99]"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#2F8F6B]/12 text-[#257355]">
                <Package size={22} strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm text-[#10243A]">المقطوعة</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-[#6B7B88]">
                  مبلغ واحد متفق عليه للبيت كله، دون حساب النقاط.
                </span>
              </span>
              <ChevronLeft size={17} className="shrink-0 text-[#C3CCD4]" />
            </button>

            <p className="pt-1 text-center text-[11px] leading-relaxed text-[#94A3AF]">
              في الحالتين تستطيع تقسيم الشغل على أربع مراحل: النشر، الحفر، التسليك، التشطيب — وتسجيل كل دفعة تستلمها.
            </p>
          </div>
        ) : null}

        {form && step === 'info' ? (
          <>
            <div className="mb-3 flex items-center justify-between rounded-2xl bg-[#F7F4EC] px-3 py-2">
              <span className="text-[11px] font-semibold text-[#6B7B88]">طريقة الحساب</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#10243A]">
                {form.mode === 'lump' ? <Package size={13} /> : <Grid3x3 size={13} />}
                {form.mode === 'lump' ? 'المقطوعة' : 'حساب النقاط'}
              </span>
            </div>

            <Field
              label="اسم المشروع"
              value={form.name}
              autoFocus
              placeholder="مثال: فيلا حي السلام"
              onChange={(v) => setForm({ ...form, name: v })}
            />

            {form.mode === 'lump' ? (
              <Field
                label="المبلغ المقطوع المتفق عليه"
                type="number"
                inputMode="decimal"
                value={form.lumpAmount}
                placeholder="0"
                suffix={currency}
                onChange={(v) => setForm({ ...form, lumpAmount: v })}
              />
            ) : (
              <p className="-mt-1 mb-3 flex items-center gap-1.5 rounded-xl bg-[#F2A626]/10 px-3 py-2 text-[11px] leading-relaxed text-[#B8791A]">
                <Coins size={13} className="shrink-0" /> تضبط سعر النقطة لكل بيت من زر «أسعار البيت» داخل المشروع.
              </p>
            )}

            <Field
              label="اسم العميل"
              value={form.client}
              placeholder="اختياري"
              onChange={(v) => setForm({ ...form, client: v })}
            />

            <PhoneField
              code={form.phoneCode}
              phone={form.phone}
              onCode={(v) => setForm({ ...form, phoneCode: v })}
              onPhone={(v) => setForm({ ...form, phone: v })}
            />

            <Field
              label="العنوان"
              value={form.address}
              placeholder="اختياري"
              onChange={(v) => setForm({ ...form, address: v })}
            />
            <Field
              label="ملاحظات"
              textarea
              value={form.notes}
              placeholder="اختياري"
              onChange={(v) => setForm({ ...form, notes: v })}
            />
          </>
        ) : null}
      </Modal>
    </div>
  )
}
