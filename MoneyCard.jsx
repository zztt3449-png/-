import { Wallet, AlertTriangle, MessageCircle } from 'lucide-react'
import { projectMoney, money, fullPhone, prettyPhone } from '../hooks/calc'
import { share } from '../lib/share'

export default function MoneyCard({ project, pointsValue, currency, onOpenPayments }) {
  const m = projectMoney(project, pointsValue)
  const empty = m.paid === 0
  const phone = prettyPhone(project?.phone, project?.phoneCode)

  return (
    <section className="card overflow-hidden">
      <div className="flex items-start justify-between gap-2 border-b border-[#10243A]/[0.07] px-4 py-3">
        <div className="min-w-0">
          <h2 className="font-display text-sm text-[#10243A]">حساب البيت</h2>
          <p className="mt-0.5 text-[11px] text-[#6B7B88]">
            {m.mode === 'lump' ? 'مقطوعة — مبلغ متفق عليه' : 'بالنقاط — يُحسب من العدّ'}
          </p>
        </div>
        {onOpenPayments ? (
          <button
            type="button"
            onClick={onOpenPayments}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#10243A] px-3 py-2 text-[11px] font-bold text-white transition active:scale-95"
          >
            <Wallet size={14} /> الدفعات
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-3 divide-x divide-[#10243A]/[0.07] text-center">
        <div className="px-1 py-3">
          <div className="truncate font-display text-sm text-[#10243A] tnum md:text-base">
            {Number(m.amount).toLocaleString('en-US')}
          </div>
          <div className="mt-0.5 text-[10px] text-[#6B7B88]">المتفق</div>
        </div>
        <div className="px-1 py-3">
          <div className="truncate font-display text-sm text-[#257355] tnum md:text-base">
            {Number(m.paid).toLocaleString('en-US')}
          </div>
          <div className="mt-0.5 text-[10px] text-[#6B7B88]">المدفوع</div>
        </div>
        <div className="px-1 py-3">
          <div className="truncate font-display text-sm text-[#B8791A] tnum md:text-base">
            {Number(m.remaining).toLocaleString('en-US')}
          </div>
          <div className="mt-0.5 text-[10px] text-[#6B7B88]">المتبقي</div>
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="h-2 overflow-hidden rounded-full bg-[#10243A]/[0.07]">
          <div
            className="h-full rounded-full bg-[#2F8F6B] transition-all duration-500"
            style={{ width: `${m.pct}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#94A3AF] tnum">
          <span>{Math.round(m.pct)}% محصّل</span>
          <span>{money(m.amount, currency)}</span>
        </div>

        {m.over ? (
          <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-[#FDF0EE] px-2.5 py-2 text-[11px] leading-relaxed text-[#C2503F]">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" /> الدفعات تجاوزت المبلغ المتفق عليه.
          </p>
        ) : null}

        {m.mode === 'lump' && m.points > 0 ? (
          <p className="mt-2 text-[11px] leading-relaxed text-[#94A3AF]">
            قيمة النقاط المحسوبة من العدّ: {money(m.points, currency)} — للاطلاع فقط، والحساب على المبلغ المقطوع.
          </p>
        ) : null}

        {phone ? (
          <button
            type="button"
            onClick={() => share.whatsapp(fullPhone(project.phone, project.phoneCode), '')}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#2F8F6B]/25 bg-[#2F8F6B]/[0.06] px-3 py-2 text-[11px] font-semibold text-[#257355] transition hover:bg-[#2F8F6B]/12 active:scale-95"
          >
            <MessageCircle size={14} /> واتساب العميل · {phone}
          </button>
        ) : null}

        {empty && onOpenPayments ? (
          <button
            type="button"
            onClick={onOpenPayments}
            className="btn-ghost mt-3 w-full !py-2.5 text-xs"
          >
            سجّل أول دفعة استلمتها
          </button>
        ) : null}
      </div>
    </section>
  )
}
