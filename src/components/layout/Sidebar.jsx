import { NAV_ITEMS } from '../../utils/constants'
import SidebarItem from './SidebarItem'
import UserMenu from './UserMenu'
import { useAuthStore } from '../../store/authStore'
import { X } from 'lucide-react'

export default function Sidebar({ mobileOpen = false, onClose }) {
    const user = useAuthStore((s) => s.user)
    const navItems = NAV_ITEMS.filter((item) => item.roles.includes(user?.role))

    return (
        <>
            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={onClose}
                    className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
                />
            )}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col bg-[#1e2342] text-white transition-transform lg:relative lg:z-auto lg:translate-x-0 ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
            {/* Logo */}
            <div className="flex items-center gap-3 px-6 py-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6c5ce7] text-lg font-bold">
                    MI
                </div>
                <div className="min-w-0 flex-1">
                    <h1 className="text-lg font-bold leading-tight">My Inventory</h1>
                    <p className="text-[10px] font-semibold tracking-wider text-slate-300">
                        Manage your inventory here
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close navigation"
                    className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
                >
                    <X size={18} />
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-2">
                {navItems.map((item) => (
                    <SidebarItem key={item.path} {...item} />
                ))}
            </nav>

            {/* User profile dropdown */}
            {user && (
                <div className="m-4 border-t border-white/10 pt-4">
                    <UserMenu />
                </div>
            )}
            </aside>
        </>
    )
}
