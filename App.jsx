import { useEffect, useRef } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { FolderOpen, BarChart3, Wrench, Zap } from 'lucide-react'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import RoomDetail from './pages/RoomDetail'
import Materials from './pages/Materials'
import Summary from './pages/Summary'
import Totals from './pages/Totals'
import Types from './pages/Types'
import ToastHost from './components/Toast'

const NAV = [
  { to: '/', label: 'المشاريع', icon: FolderOpen, end: true },
  { to: '/totals', label: 'الحصيلة', icon: BarChart3, end: false },
  { to: '/types', label: 'الأنواع', icon: Wrench, end: false },
]

function ScrollReset({ scrollRef }) {
  const { pathname } = useLocation()
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [pathname, scrollRef])
  return null
}

function SideNav() {
  return (
    <aside className="hidden shrink-0 flex-col border-l border-[#10243A]/[0.07] bg-white/55 px-3 pb-6 pt-[calc(env(safe-area-inset-top)+1.25rem)] backdrop-blur md:flex md:w-60">
      <div className="flex items-center gap-2.5 px-2 pb-6">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#10243A]">
          <Zap size={20} className="text-[#F2A626]" fill="#F2A626" />
        </div>
        <div>
          <div className="font-display text-base leading-none text-[#10243A]">نقطة ونور</div>
          <div className="mt-1 text-[11px] text-[#6B7B88]">دفتر نقاط الكهرباء</div>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'bg-[#10243A] text-white shadow-sm'
                  : 'text-[#5A6B78] hover:bg-[#10243A]/[0.05] hover:text-[#10243A]'
              }`
            }
          >
            <item.icon size={18} strokeWidth={2} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto px-2 text-[11px] leading-relaxed text-[#98A5B0]">
        احسب بدقة، سعّر بثقة.
      </div>
    </aside>
  )
}

function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#10243A]/[0.08] bg-[#FDFBF6]/92 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl md:hidden">
      <div className="flex items-stretch">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 py-2 transition ${
                isActive ? 'text-[#10243A]' : 'text-[#93A1AD]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`grid h-8 w-12 place-items-center rounded-full transition ${
                    isActive ? 'bg-[#F2A626]/22' : ''
                  }`}
                >
                  <item.icon size={19} strokeWidth={isActive ? 2.3 : 1.8} />
                </span>
                <span className="text-[10px] font-bold">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default function App() {
  const scrollRef = useRef(null)

  useEffect(() => {
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'
  }, [])

  return (
    <HashRouter>
      <div className="flex h-full text-[#10243A]">
        <SideNav />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <main ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <ScrollReset scrollRef={scrollRef} />
            <Routes>
              <Route path="/" element={<Projects />} />
              <Route path="/totals" element={<Totals />} />
              <Route path="/types" element={<Types />} />
              <Route path="/project/:projectId" element={<ProjectDetail />} />
              <Route path="/project/:projectId/room/:roomId" element={<RoomDetail />} />
              <Route path="/project/:projectId/summary" element={<Summary />} />
              <Route path="/project/:projectId/materials" element={<Materials />} />
              <Route path="*" element={<Projects />} />
            </Routes>
          </main>
          <BottomNav />
        </div>
        <ToastHost />
      </div>
    </HashRouter>
  )
}
