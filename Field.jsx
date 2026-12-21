export default function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  inputMode,
  textarea = false,
  autoFocus = false,
  suffix,
}) {
  return (
    <label className="mb-3 block last:mb-0">
      <span className="label-xs">{label}</span>
      {textarea ? (
        <textarea
          rows={3}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="input-base resize-none"
        />
      ) : (
        <div className="relative">
          <input
            type={type}
            inputMode={inputMode}
            value={value}
            autoFocus={autoFocus}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={`input-base ${suffix ? 'pl-16' : ''}`}
          />
          {suffix ? (
            <span className="pointer-events-none absolute bottom-3 left-3.5 text-xs font-semibold text-[#94A3AF]">
              {suffix}
            </span>
          ) : null}
        </div>
      )}
    </label>
  )
}
