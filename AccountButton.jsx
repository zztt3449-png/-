import { auth } from '../lib/auth'

export default function AccountButton({ user }) {
  if (!user) {
    return (
      <button
        type="button"
        onClick={() => auth.signIn()}
        className="rounded-full bg-[#10243A] px-4 py-2 text-xs font-bold text-white transition active:scale-95"
      >
        دخول
      </button>
    )
  }

  const name = (user.displayName || user.email || '؟').trim()
  const initial = name.charAt(0).toUpperCase()

  return (
    <button
      type="button"
      onClick={() => auth.signIn()}
      aria-label="الحساب"
      className="grid h-10 w-10 place-items-center rounded-full bg-[#F2A626] font-display text-base text-[#10243A] transition active:scale-95"
    >
      {initial}
    </button>
  )
}
