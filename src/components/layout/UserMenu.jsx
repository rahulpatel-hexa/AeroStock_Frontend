import { useEffect, useState } from 'react'
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react'
import { ChevronsUpDown, LogOut, Settings } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { queryClient } from '../../lib/queryClient'

function getInitials(name = '') {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('')
}

function UserAvatar({ profileImageUrl, logoUrl, userName, companyName, initials }) {
    const [failedImageUrl, setFailedImageUrl] = useState(null)

    useEffect(() => {
        setFailedImageUrl(null)
    }, [profileImageUrl, logoUrl])

    const imageUrl =
        (profileImageUrl && profileImageUrl !== failedImageUrl && profileImageUrl) ||
        (logoUrl && logoUrl !== failedImageUrl && logoUrl)
    const imageAlt =
        imageUrl === profileImageUrl
            ? `${userName} profile image`
            : `${companyName || userName} logo`

    return (
        <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-200 text-sm font-bold text-slate-800">
            {imageUrl ? (
                <img
                    src={imageUrl}
                    alt={imageAlt}
                    className="size-full object-cover"
                    onError={() => setFailedImageUrl(imageUrl)}
                />
            ) : (
                initials
            )}
        </div>
    )
}

export default function UserMenu() {
    const user = useAuthStore((s) => s.user)
    const logout = useAuthStore((s) => s.logout)
    const navigate = useNavigate()

    if (!user) return null

    const companyName = user.company?.companyName || user.company?.name
    const logoUrl = user.company?.logoUrl
    const isCompany = user.role === 'COMPANY'
    const profileImageUrl = isCompany ? null : user.profileImageUrl
    const initials = getInitials(isCompany ? companyName || user.name : user.name) || '?'

    const handleLogout = () => {
        logout()
        queryClient.clear()
        navigate('/login', { replace: true })
    }

    return (
        <Menu>
            <MenuButton className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/10 data-[open]:bg-white/10 focus:outline-none">
                <UserAvatar
                    profileImageUrl={profileImageUrl}
                    logoUrl={isCompany ? logoUrl : null}
                    userName={user.name}
                    companyName={companyName}
                    initials={initials}
                />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    {companyName && (
                        <p className="truncate text-xs text-slate-200">{companyName}</p>
                    )}
                    <p className="truncate text-[10px] uppercase tracking-wide text-slate-400">
                        {user.role}
                    </p>
                </div>
                <ChevronsUpDown size={16} className="shrink-0 text-slate-400" />
            </MenuButton>

            <MenuItems
                transition
                anchor={{ to: 'top start', gap: 8 }}
                className="z-50 w-(--button-width) min-w-56 rounded-lg bg-white text-slate-800 shadow-lg ring-1 ring-black/10 transition duration-100 ease-out focus:outline-none data-[closed]:scale-95 data-[closed]:opacity-0"
            >
                <div className="flex items-center gap-3 border-b border-slate-200 px-3 py-3">
                    <UserAvatar
                        profileImageUrl={profileImageUrl}
                        logoUrl={isCompany ? logoUrl : null}
                        userName={user.name}
                        companyName={companyName}
                        initials={initials}
                    />
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{user.name}</p>
                        {companyName && (
                            <p className="truncate text-xs text-slate-500">{companyName}</p>
                        )}
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                    </div>
                </div>

                <MenuItem>
                    <Link
                        to="/settings"
                        className="flex items-center gap-3 px-3 py-2.5 text-sm data-[focus]:bg-slate-100"
                    >
                        <Settings size={16} className="text-slate-500" />
                        Settings
                    </Link>
                </MenuItem>

                <MenuItem>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-b-lg border-t border-slate-200 px-3 py-2.5 text-sm data-[focus]:bg-slate-100"
                    >
                        <LogOut size={16} className="text-slate-500" />
                        Log Out
                    </button>
                </MenuItem>
            </MenuItems>
        </Menu>
    )
}
