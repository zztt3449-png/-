import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Plus, Pencil, ChevronLeft, DoorOpen, Trash2, BarChart3, Layers, Coins, Package } from 'lucide-react'
import { useAppData } from '../hooks/useAppData'
import {
  roomSummary,
  roomsSummary,
  projectTypeMap,
  customPriceCount,
  projectMoney,
  projectMode,
  phaseStatus,
  toNum,
  money,
  plainNumber,
  digitsOf,
  prettyPhone,
  materialsOf,
  DIAL_DEFAULT,
} from '../hooks/calc'
import { db } from '../lib/db'
import Modal from '../components/Modal'
import Field from '../components/Field'
import PageHeader from '../components/PageHeader'
import TypeIcon from '../components/TypeIcon'
import MoneyCard from '../components/MoneyCard'
import PhasesCard from '../components/PhasesCard'
import PhaseModal from '../components/PhaseModal'
import PaymentsModal from '../components/PaymentsModal'
import PhoneField from '../components/PhoneField'
import { showToast } from '../components/Toast'

const ROOM_SUGGESTIONS = ['الصالون', 'المطبخ', 'الحمام', 'غرفة النوم', 'غرفة الضيوف', 'الممر', 'السلالم', 'الغرفة الرئيسية', 'المرآب', 'السطح']

export default function ProjectDetail() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { projects, rooms, types, typeMap, currency, ownerName, dialCode, loading } = useAppData()

  const [roomForm, setRoomForm] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [roomMenu, setRoomMenu] = useState(null)
  const [priceForm, setPriceForm] = useState(null)
  const [payOpen, setPayOpen] = useState(false)
  const [phaseOpen, setPhaseOpen] = useState(null)
  const [saving, setSaving] = useState(false)

  const project = projects.find((p) => p.id === projectId)

  // This house's own point prices (falls back to the defaults).
  const effMap = useMemo(() => projectTypeMap(project, typeMap), [project, typeMap])
  const customCount = customPriceCount(project)

  const projectRooms = useMemo(
    () => rooms.filter((r) => r.projectId === projectId),
    [rooms, projectId]
  )

  const totals = useMemo(() => roomsSummary(projectRooms, effMap), [projectRooms, effMap])
  const cash = useMemo(() => projectMoney(project, totals.value), [project, totals.value])
  const materialItems = useMemo(() => materialsOf(project), [project])
  const pendingMaterials = materialItems.filter((m) => !m.bought).length
  const clientPhone = project ? prettyPhone(project.phone, project.phoneCode) : ''

  async function addRoom() {
    if (!roomForm || !roomForm.name.trim()) {
      showToast('اكتب اسم الغرفة', 'error')
      return
    }
    setSaving(true)
    try {
      const row = await db.insert('rooms', {
        projectId,
        name: roomForm.name.trim(),
        points: {},
        extras: [],
      })
      setRoomForm(null)
      if (row?.id) navigate(`/project/${projectId}/room/${row.id}`)
    } catch {
      showToast('تعذّر إضافة الغرفة', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function saveProject() {
    if (!editForm) return
    const isLump = editForm.mode === 'lump'
    const lump = toNum(editForm.lumpAmount)
    if (isLump && lump <= 0) {
      showToast('اكتب المبلغ المقطوع المتفق عليه', 'error')
      return
    }
    setSaving(true)
    try {
      await db.update('projects', projectId, {
        name: editForm.name.trim() || project.name,
        client: editForm.client.trim(),
        phone: digitsOf(editForm.phone),
        phoneCode: editForm.phoneCode || DIAL_DEFAULT,
        address: editForm.address.trim(),
        notes: editForm.notes.trim(),
        mode: isLump ? 'lump' : 'points',
        lumpAmount: isLump ? Math.round(lump * 100) / 100 : 0,
      })
      setEditForm(null)
      showToast('تم تحديث المشروع')
    } catch {
      showToast('تعذّر التحديث', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function renameRoom() {
    if (!roomMenu || !roomMenu.name.trim()) return
    try {
      await db.update('rooms', roomMenu.id, { name: roomMenu.name.trim() })
      setRoomMenu(null)
      showToast('تم تعديل اسم الغرفة')
    } catch {
      showToast('تعذّر التعديل', 'error')
    }
  }

  async function deleteRoom() {
    if (!roomMenu) return
    try {
      await db.delete('rooms', roomMenu.id)
      setRoomMenu(null)
      showToast('تم حذف الغرفة')
    } catch {
      showToast('تعذّر الحذف', 'error')
    }
  }

  async function setPhaseStatus(phaseId, next) {
    setPhaseOpen(phaseId)
    try {
      await db.update('projects', projectId, {
        phases: { ...(project.phases || {}), [phaseId]: next },
      })
    } catch {
      showToast('تعذّر تحديث المرحلة', 'error')
    }
  }

  // Save one phase's preparation list on this house only.
  async function savePhaseSetup(phaseId, items) {
    try {
      await db.update('projects', projectId, {
        phaseSetup: { ...(project.phaseSetup || {}), [phaseId]: items },
      })
    } catch {
      showToast('تعذّر حفظ قائمة التجهيز', 'error')
    }
  }

  async function addPayment(payment) {
    try {
      await db.update('projects', projectId, {
        payments: [...(Array.isArray(project.payments) ? project.payments : []), payment],
      })
      showToast('سُجّلت الدفعة')
    } catch {
      showToast('تعذّر حفظ الدفعة', 'error')
    }
  }

  // Record whether the WhatsApp notice for one payment went out (and why not).
  async function updatePayment(payment, patch) {
    const current = Array.isArray(project.payments) ? project.payments : []
    // The live row may not have caught up with the write we just made — keep the
    // payment in the list either way so a status note never drops it.
    const base = current.some((p) => p && p.id === payment.id) ? current : [...current, payment]
    const list = base.map((p) => (p && p.id === payment.id ? { ...p, ...patch } : p))
    try {
      await db.update('projects', projectId, { payments: list })
    } catch {
      // The payment itself is saved — a failed status write must not alarm the user.
    }
  }

  async function removePayment(id) {
    try {
      await db.update('projects', projectId, {
        payments: (Array.isArray(project.payments) ? project.payments : []).filter((p) => p && p.id !== id),
      })
      showToast('حُذفت الدفعة')
    } catch {
      showToast('تعذّر حذف الدفعة', 'error')
    }
  }

  function openPrices() {
    const draft = {}
    for (const t of types) {
      const raw = project && project.prices ? project.prices[t.id] : undefined
      draft[t.id] = raw === undefined || raw === null ? '' : String(raw)
    }
    setPriceForm(draft)
  }

  async function savePrices() {
    if (!priceForm) return
    const clean = {}
    for (const [id, v] of Object.entries(priceForm)) {
      if (v === '' || v === null || v === undefined) continue
      const n = Number(v)
      if (!Number.isFinite(n) || n < 0) continue
      clean[id] = Math.round(n * 100) / 100
    }
    setSaving(true)
    try {
      await db.update('projects', projectId, { prices: clean })
      setPriceForm(null)
      showToast('حُفظت أسعار هذا البيت')
    } catch {
      showToast('تعذّر حفظ الأسعار', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function clearPrices() {
    setSaving(true)
    try {
      await db.update('projects', projectId, { prices: {} })
      setPriceForm(null)
      showToast('رجعت إلى أسعارك الافتراضية')
    } catch {
      showToast('تعذّر الحفظ', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!project) {
    return (
      <div className="pb-28 md:pb-12">
        <PageHeader title="المشروع" onBack={() => navigate('/')} />
        <div className="mx-auto max-w-6xl px-4 py-16 text-center md:px-8">
          {loading ? (
            <div className="mx-auto h-24 max-w-sm animate-pulse rounded-3xl bg-white/70" />
          ) : (
            <>
              <p className="text-sm text-[#6B7B88]">لم نجد هذا المشروع.</p>
              <button type="button" onClick={() => navigate('/')} className="btn-primary mt-4">
                رجوع إلى المشاريع
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="pb-28 md:pb-12">
      <PageHeader
        title={project.name}
        subtitle={[project.client, project.address].filter(Boolean).join(' · ') || 'بدون تفاصيل'}
        onBack={() => navigate('/')}
        right={
          <button
            type="button"
            aria-label="تعديل المشروع"
            onClick={() =>
              setEditForm({
                name: project.name || '',
                client: project.client || '',
                phone: project.phone || '',
                phoneCode: project.phoneCode || dialCode || DIAL_DEFAULT,
                address: project.address || '',
                notes: project.notes || '',
                mode: projectMode(project),
                lumpAmount: project.lumpAmount ? String(project.lumpAmount) : '',
              })
            }
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[#10243A] shadow-sm transition active:scale-95"
          >
            <Pencil size={16} />
          </button>
        }
      />

      <div className="mx-auto w-full max-w-6xl px-4 pt-4 md:px-8 md:pt-6">
        <div className="grid grid-cols-3 gap-2.5 md:gap-3">
          <div className="card p-3 text-center md:p-4">
            <div className="font-display text-xl text-[#10243A] tnum md:text-2xl">
              {plainNumber(totals.count)}
            </div>
            <div className="text-[10px] text-[#6B7B88] md:text-xs">مجموع النقاط</div>
          </div>
          <div className="card p-3 text-center md:p-4">
            <div className="font-display text-xl text-[#10243A] tnum md:text-2xl">
              {plainNumber(projectRooms.length)}
            </div>
            <div className="text-[10px] text-[#6B7B88] md:text-xs">عدد الغرف</div>
          </div>
          <div className="card p-3 text-center md:p-4">
            <div className="truncate font-display text-xl text-[#B8791A] tnum md:text-2xl">
              {Number(cash.amount).toLocaleString('en-US')}
            </div>
            <div className="text-[10px] text-[#6B7B88] md:text-xs">
              {cash.mode === 'lump' ? 'المقطوعة' : 'القيمة'} {currency}
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4 md:gap-3">
          <button
            type="button"
            onClick={() => setRoomForm({ name: '' })}
            className="btn-amber w-full !py-3.5"
          >
            <Plus size={18} strokeWidth={2.6} /> إضافة غرفة
          </button>
          <button
            type="button"
            onClick={() => navigate(`/project/${projectId}/summary`)}
            className="btn-ghost w-full !py-3.5"
          >
            <BarChart3 size={18} /> الحصيلة
          </button>
          <button
            type="button"
            onClick={openPrices}
            className="btn-ghost w-full !py-3.5"
          >
            <Coins size={18} /> أسعار البيت
            {customCount > 0 ? (
              <span className="rounded-full bg-[#F2A626] px-1.5 py-0.5 text-[10px] font-bold text-[#10243A] tnum">
                {customCount}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => navigate(`/project/${projectId}/materials`)}
            className="btn-ghost w-full !py-3.5"
          >
            <Package size={18} /> أدوات البيت
            {pendingMaterials > 0 ? (
              <span className="rounded-full bg-[#F2A626] px-1.5 py-0.5 text-[10px] font-bold text-[#10243A] tnum">
                {pendingMaterials}
              </span>
            ) : null}
          </button>
        </div>

        {cash.mode === 'lump' ? (
          <p className="mt-2 px-1 text-[11px] leading-relaxed text-[#94A3AF]">
            هذا البيت بالمقطوعة — الحساب على المبلغ المتفق عليه، والنقاط تُعدّ للاطلاع عليها فقط.
          </p>
        ) : (
          <p className="mt-2 px-1 text-[11px] leading-relaxed text-[#94A3AF]">
            {customCount > 0
              ? 'هذا البيت له أسعار نقاط خاصة به، والحساب هنا يعتمد عليها وحدها.'
              : 'الحساب يعتمد على أسعارك الافتراضية — اضغط «أسعار البيت» لتخصيص سعر النقطة في هذا البيت.'}
          </p>
        )}

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <MoneyCard
            project={project}
            pointsValue={totals.value}
            currency={currency}
            onOpenPayments={() => setPayOpen(true)}
          />
          <PhasesCard project={project} currency={currency} onOpen={setPhaseOpen} />
        </div>

        {project.notes ? (
          <div className="mt-3 rounded-2xl border border-[#10243A]/[0.08] bg-white/60 p-3 text-xs leading-relaxed text-[#5A6B78]">
            <span className="font-bold text-[#10243A]">ملاحظات: </span>
            {project.notes}
          </div>
        ) : null}

        <div className="mb-3 mt-6 flex items-center justify-between">
          <h2 className="font-display text-base text-[#10243A]">الغرف</h2>
          <span className="text-xs font-semibold text-[#6B7B88] tnum">{plainNumber(projectRooms.length)}</span>
        </div>

        {projectRooms.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-[#10243A]/[0.12] bg-white/40 px-5 py-10 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#F2A626]/15 text-[#B8791A]">
              <DoorOpen size={26} strokeWidth={1.7} />
            </div>
            <div className="mt-3 font-display text-base text-[#10243A]">لا توجد غرف بعد</div>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#6B7B88]">
              أضف الغرف واحدة واحدة، ثم احسب نقاط كل غرفة حسب نوعها.
            </p>
            <button type="button" onClick={() => setRoomForm({ name: '' })} className="btn-primary mt-4">
              <Plus size={17} /> أضف أول غرفة
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            {projectRooms.map((room, index) => {
              const s = roomSummary(room, typeMap)
              const preview = s.lines.slice(0, 3)
              return (
                <div
                  key={room.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/project/${projectId}/room/${room.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') navigate(`/project/${projectId}/room/${room.id}`)
                  }}
                  style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
                  className="rise card flex cursor-pointer items-center gap-3 p-3.5 transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F2A626]/15 text-[#B8791A]">
                    <DoorOpen size={20} strokeWidth={1.8} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[#10243A]">{room.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6B7B88]">
                      {preview.length === 0 ? (
                        <span>لم تُحسب النقاط بعد</span>
                      ) : (
                        preview.map((line) => (
                          <span key={line.key} className="inline-flex items-center gap-1">
                            <TypeIcon name={line.icon} size={11} /> {line.qty} {line.name}
                          </span>
                        ))
                      )}
                      {s.lines.length > 3 ? <span>+{s.lines.length - 3}</span> : null}
                    </div>
                  </div>

                  <div className="shrink-0 text-center">
                    <div className="font-display text-lg text-[#10243A] tnum">{s.count}</div>
                    <div className="text-[10px] text-[#94A3AF]">نقطة</div>
                  </div>

                  <button
                    type="button"
                    aria-label="خيارات الغرفة"
                    onClick={(e) => {
                      e.stopPropagation()
                      setRoomMenu({ ...room, name: room.name })
                    }}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#94A3AF] transition hover:bg-[#10243A]/[0.06] hover:text-[#10243A]"
                  >
                    <Layers size={16} />
                  </button>
                  <ChevronLeft size={17} className="shrink-0 text-[#C3CCD4]" />
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* add room */}
      <Modal
        open={!!roomForm}
        onClose={() => setRoomForm(null)}
        title="غرفة جديدة"
        subtitle="اختر اسماً سريعاً أو اكتب اسماً خاصاً"
        footer={
          <button type="button" onClick={addRoom} disabled={saving} className="btn-primary w-full">
            {saving ? 'جارٍ الإضافة…' : 'إضافة الغرفة'}
          </button>
        }
      >
        {roomForm ? (
          <>
            <Field
              label="اسم الغرفة"
              value={roomForm.name}
              autoFocus
              placeholder="مثال: المطبخ"
              onChange={(v) => setRoomForm({ name: v })}
            />
            <div className="flex flex-wrap gap-1.5">
              {ROOM_SUGGESTIONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setRoomForm({ name })}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    roomForm.name === name
                      ? 'border-[#F2A626] bg-[#F2A626]/15 text-[#10243A]'
                      : 'border-[#10243A]/[0.1] bg-white text-[#5A6B78] hover:border-[#F2A626]/60'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </>
        ) : null}
      </Modal>

      {/* edit project */}
      <Modal
        open={!!editForm}
        onClose={() => setEditForm(null)}
        title="بيانات المشروع"
        footer={
          <button type="button" onClick={saveProject} disabled={saving} className="btn-primary w-full">
            {saving ? 'جارٍ الحفظ…' : 'حفظ'}
          </button>
        }
      >
        {editForm ? (
          <>
            <div className="mb-3">
              <span className="label-xs">طريقة الحساب</span>
              <div className="mt-1.5 flex gap-1.5 rounded-xl bg-[#F7F4EC] p-1">
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, mode: 'points' })}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition ${
                    editForm.mode === 'lump' ? 'text-[#6B7B88]' : 'bg-[#10243A] text-white shadow-sm'
                  }`}
                >
                  حساب النقاط
                </button>
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, mode: 'lump' })}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition ${
                    editForm.mode === 'lump' ? 'bg-[#10243A] text-white shadow-sm' : 'text-[#6B7B88]'
                  }`}
                >
                  المقطوعة
                </button>
              </div>
            </div>

            {editForm.mode === 'lump' ? (
              <Field
                label="المبلغ المقطوع المتفق عليه"
                type="number"
                inputMode="decimal"
                suffix={currency}
                value={editForm.lumpAmount}
                placeholder="0"
                onChange={(v) => setEditForm({ ...editForm, lumpAmount: v })}
              />
            ) : null}

            <Field label="اسم المشروع" value={editForm.name} onChange={(v) => setEditForm({ ...editForm, name: v })} />
            <Field label="اسم العميل" value={editForm.client} onChange={(v) => setEditForm({ ...editForm, client: v })} />
            <PhoneField
              code={editForm.phoneCode}
              phone={editForm.phone}
              onCode={(v) => setEditForm({ ...editForm, phoneCode: v })}
              onPhone={(v) => setEditForm({ ...editForm, phone: v })}
            />
            <Field label="العنوان" value={editForm.address} onChange={(v) => setEditForm({ ...editForm, address: v })} />
            <Field
              label="ملاحظات"
              textarea
              value={editForm.notes}
              onChange={(v) => setEditForm({ ...editForm, notes: v })}
            />
          </>
        ) : null}
      </Modal>

      {/* per-house prices */}
      <Modal
        open={!!priceForm}
        onClose={() => setPriceForm(null)}
        title="أسعار نقاط هذا البيت"
        subtitle="اكتب سعر النقطة لهذا البيت — اتركه فارغاً ليبقى السعر الافتراضي"
        footer={
          <div className="flex gap-2">
            <button type="button" onClick={savePrices} disabled={saving} className="btn-primary flex-1">
              {saving ? 'جارٍ الحفظ…' : 'حفظ الأسعار'}
            </button>
          </div>
        }
      >
        {priceForm ? (
          <>
            {types.map((t) => {
              const def = Number(t.price) || 0
              return (
                <div
                  key={t.id}
                  className="flex items-center gap-3 border-b border-[#10243A]/[0.06] py-2.5 last:border-0"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F2A626]/15 text-[#B8791A]">
                    <TypeIcon name={t.icon} size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[#10243A]">{t.name}</div>
                    <div className="text-[11px] text-[#94A3AF] tnum">
                      الافتراضي {money(def, currency)} · {currency} / نقطة
                    </div>
                  </div>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={priceForm[t.id] ?? ''}
                    placeholder={String(def)}
                    onChange={(e) => setPriceForm((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    className="w-20 rounded-xl border border-[#10243A]/[0.12] bg-[#F7F4EC]/70 px-2.5 py-2 text-sm font-semibold text-[#10243A] outline-none transition focus:border-[#F2A626] focus:bg-white tnum"
                  />
                </div>
              )
            })}
            <button
              type="button"
              onClick={clearPrices}
              disabled={saving}
              className="mt-3 w-full rounded-xl border border-[#10243A]/[0.12] px-3 py-2.5 text-xs font-semibold text-[#5A6B78] transition hover:bg-[#10243A]/[0.03]"
            >
              إرجاع كل الأسعار إلى الافتراضي
            </button>
          </>
        ) : null}
      </Modal>

      <PhaseModal
        open={!!phaseOpen}
        phaseId={phaseOpen}
        project={project}
        onClose={() => setPhaseOpen(null)}
        onStatus={setPhaseStatus}
        onSaveList={savePhaseSetup}
      />

      <PaymentsModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        project={project}
        currency={currency}
        contractAmount={cash.amount}
        receiver={ownerName}
        onAdd={addPayment}
        onRemove={removePayment}
        onUpdate={updatePayment}
      />

      {/* room options */}
      <Modal open={!!roomMenu} onClose={() => setRoomMenu(null)} title="خيارات الغرفة" subtitle={roomMenu?.name}>
        {roomMenu ? (
          <>
            <Field label="اسم الغرفة" value={roomMenu.name} onChange={(v) => setRoomMenu({ ...roomMenu, name: v })} />
            <button type="button" onClick={renameRoom} className="btn-primary mb-2 w-full">
              حفظ الاسم
            </button>
            <button
              type="button"
              onClick={deleteRoom}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C2503F]/25 bg-[#FDF0EE] px-4 py-3 text-sm font-semibold text-[#C2503F] transition hover:bg-[#FBE3DF]"
            >
              <Trash2 size={16} /> حذف الغرفة
            </button>
          </>
        ) : null}
      </Modal>
    </div>
  )
}
