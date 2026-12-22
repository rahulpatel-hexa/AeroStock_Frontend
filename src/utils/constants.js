import {
  LayoutDashboard,
  Package,
  Layers,
  History,
  BarChart3,
  Settings,
  Users,
  Contact,
  ReceiptText,
  Building2,
  Factory,
} from 'lucide-react'

export const NAV_ITEMS = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'COMPANY', 'STAFF'] },
  { label: 'Inventory', path: '/inventory', icon: Package, roles: ['COMPANY', 'STAFF'] },
  { label: 'Categories', path: '/categories', icon: Layers, roles: ['COMPANY', 'STAFF'] },
  { label: 'Manufacturers', path: '/manufacturers', icon: Factory, roles: ['COMPANY', 'STAFF'] },
  { label: 'Stock History', path: '/stock-history', icon: History, roles: ['COMPANY', 'STAFF'] },
  { label: 'Customers', path: '/customers', icon: Contact, roles: ['COMPANY', 'STAFF'] },
  { label: 'Companies', path: '/companies', icon: Building2, roles: ['ADMIN'] },
  { label: 'Invoices', path: '/invoices', icon: ReceiptText, roles: ['COMPANY', 'STAFF'] },
  { label: 'Users', path: '/users', icon: Users, roles: ['COMPANY'] },
  // { label: 'Reports', path: '/reports', icon: BarChart3, roles: ['COMPANY', 'STAFF'] },
  { label: 'Settings', path: '/settings', icon: Settings, roles: ['ADMIN', 'COMPANY', 'STAFF'] },
]


export const CATEGORIES = ['Electrical', 'Engine', 'Avionics', 'Landing Gear', 'Hydraulics', 'Cabin']
export const MANUFACTURERS = ['Boeing', 'Airbus', 'Honeywell', 'Collins Aerospace', 'GE Aviation']
export const CONDITIONS = ['New', 'Serviceable', 'Overhauled', 'Repairable', 'Scrap']
export const CURRENCIES = ['INR']  //  'USD', 'EUR', 'GBP'