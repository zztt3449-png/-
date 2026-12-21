import { DIAL_CODES } from '../hooks/calc'

// Client WhatsApp number — fixed to Iraq (+964).
const only = DIAL_CODES.length === 1 ? DIAL_CODES[0] : null

export default function PhoneField({ code, phone, onCode, onPhone, label = 'رقم هاتف العميل (واتساب)' }) {
  return (
    <label className="mb-3 block last:mb-0">
      <span className="label-xs">{label}</span>
      <div className="flex gap-2">
        {only ? (
          <span className="grid w-24 shrink-0 place-items-center rounded-xl border border-[#10243A]/[0.12] bg-[#10243A]/[0.04] text-xs font-bold text-[#10243A] tnum">
            <span>
              {only.name} +{only.code}
            </span>
          </span>
        ) : (
          <div className="relative w-32 shrink-0">
            <select
              value={code || '964'}
              onChange={(e) => onCode(e.target.value)}
              className="input-base appearance-none pl-2 pr-6 tnum"
            >
              {DIAL_CODES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} +{c.code}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-[#94A3AF]">
              ▾
            </span>
          </div>
        )}
        <input
          type="tel"
          inputMode="tel"
          value={phone || ''}
          placeholder="7701234567"
          onChange={(e) => onPhone(e.target.value)}
          className="input-base min-w-0 flex-1 tnum"
        />
      </div>
      <span className="mt-1 block text-[11px] leading-relaxed text-[#94A3AF]">
        رقم عراقي بدون 0 في البداية — يُستخدم لإرسال إشعار كل دفعة على واتساب.
      </span>
    </label>
  )
}
