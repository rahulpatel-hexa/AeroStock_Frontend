import { useState } from 'react'
import { Bell, LockKeyhole, Settings as SettingsIcon, UserRound } from 'lucide-react'
import ProfileTab from './ProfileTab'
import PasswordTab from './PasswordTab'
import StockAlertTab from './StockAlertTab'

const TABS = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'password', label: 'Password', icon: LockKeyhole },
  { id: 'stock-alert', label: 'Stock Alert', icon: Bell },
]

export default function Settings() {
  const [activeTab, setActiveTab] = useState('stock-alert')

  return (
    <div className="-m-8 min-h-full bg-[#f8faff]">
      <div className="flex h-24 items-center gap-4 border-b border-slate-200 bg-white px-8">
        <div className="flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
          <SettingsIcon size={29} strokeWidth={2.2} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage your profile, security, and system preferences.
          </p>
        </div>
      </div>

      <div className="flex min-h-[calc(100%-6rem)]">
        <nav className="w-56 shrink-0 border-r border-slate-200 bg-white px-4 py-6">
          <div className="space-y-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm transition ${
                  activeTab === id
                    ? 'bg-[#f1efff] font-semibold text-[#5b43ef]'
                    : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                {activeTab === id && (
                  <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-[#5b43ef]" />
                )}
                <Icon size={18} strokeWidth={2} />
                {label}
              </button>
            ))}
          </div>
        </nav>

        <div className="min-w-0 flex-1 p-8">
          {activeTab === 'profile' && <ProfileTab />}
          {activeTab === 'password' && <PasswordTab />}
          {activeTab === 'stock-alert' && <StockAlertTab />}
        </div>
      </div>
    </div>
  )
}
