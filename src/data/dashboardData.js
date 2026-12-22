const relativeDate = (daysAgo) => {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString()
}

const invoiceSamples = [
  ['INV-2026-1048', 0, 'Skyline Aviation', 42800, 'Pending', [['Engine oil filter', 12], ['Hydraulic seal kit', 4]]],
  ['INV-2026-1047', 0, 'Northstar Air', 76500, 'Paid', [['Landing light assembly', 3], ['Cabin air filter', 10]]],
  ['INV-2026-1046', 1, 'AeroWorks Services', 31200, 'Paid', [['Engine oil filter', 8], ['Brake pad set', 2]]],
  ['INV-2026-1045', 2, 'Bluebird Aviation', 58400, 'Overdue', [['Hydraulic seal kit', 6], ['Cabin air filter', 8]]],
  ['INV-2026-1044', 3, 'Skyline Aviation', 24900, 'Paid', [['Brake pad set', 3], ['Engine oil filter', 5]]],
  ['INV-2026-1043', 4, 'Meridian Air Charter', 91200, 'Pending', [['Landing light assembly', 4], ['Hydraulic seal kit', 7]]],
  ['INV-2026-1042', 5, 'Northstar Air', 37600, 'Paid', [['Cabin air filter', 12], ['Brake pad set', 2]]],
  ['INV-2026-1041', 6, 'AeroWorks Services', 64800, 'Paid', [['Engine oil filter', 14], ['Landing light assembly', 2]]],
  ['INV-2026-1040', 8, 'Bluebird Aviation', 45300, 'Overdue', [['Hydraulic seal kit', 5], ['Brake pad set', 4]]],
  ['INV-2026-1039', 10, 'Meridian Air Charter', 82700, 'Paid', [['Landing light assembly', 3], ['Cabin air filter', 16]]],
  ['INV-2026-1038', 12, 'Skyline Aviation', 29600, 'Paid', [['Engine oil filter', 9], ['Hydraulic seal kit', 2]]],
  ['INV-2026-1037', 14, 'Northstar Air', 53800, 'Pending', [['Brake pad set', 5], ['Cabin air filter', 10]]],
  ['INV-2026-1036', 16, 'AeroWorks Services', 71900, 'Paid', [['Landing light assembly', 4], ['Engine oil filter', 7]]],
  ['INV-2026-1035', 18, 'Bluebird Aviation', 34200, 'Paid', [['Hydraulic seal kit', 4], ['Cabin air filter', 9]]],
  ['INV-2026-1034', 20, 'Meridian Air Charter', 96700, 'Overdue', [['Landing light assembly', 5], ['Brake pad set', 6]]],
  ['INV-2026-1033', 22, 'Skyline Aviation', 41700, 'Paid', [['Engine oil filter', 11], ['Cabin air filter', 7]]],
  ['INV-2026-1032', 25, 'Northstar Air', 68300, 'Paid', [['Hydraulic seal kit', 8], ['Landing light assembly', 2]]],
  ['INV-2026-1031', 28, 'AeroWorks Services', 35400, 'Pending', [['Brake pad set', 4], ['Engine oil filter', 6]]],
  ['INV-2026-1030', 32, 'Bluebird Aviation', 79400, 'Paid', [['Landing light assembly', 4], ['Cabin air filter', 14]]],
  ['INV-2026-1029', 38, 'Meridian Air Charter', 52900, 'Paid', [['Hydraulic seal kit', 6], ['Engine oil filter', 8]]],
  ['INV-2026-1028', 45, 'Skyline Aviation', 63800, 'Overdue', [['Brake pad set', 7], ['Landing light assembly', 2]]],
  ['INV-2026-1027', 53, 'Northstar Air', 38700, 'Paid', [['Cabin air filter', 11], ['Hydraulic seal kit', 3]]],
  ['INV-2026-1026', 61, 'AeroWorks Services', 88600, 'Paid', [['Landing light assembly', 5], ['Engine oil filter', 10]]],
  ['INV-2026-1025', 74, 'Bluebird Aviation', 46900, 'Pending', [['Brake pad set', 5], ['Cabin air filter', 9]]],
  ['INV-2026-1024', 88, 'Meridian Air Charter', 72100, 'Paid', [['Hydraulic seal kit', 7], ['Landing light assembly', 3]]],
].map(([invoiceNumber, daysAgo, customer, amount, status, products]) => ({
  invoiceNumber,
  date: relativeDate(daysAgo),
  customer,
  amount,
  status,
  products: products.map(([name, quantity]) => ({ name, quantity })),
}))

export const DEMO_INVOICES = invoiceSamples

export const DEMO_LOW_STOCK = [
  { name: 'Hydraulic seal kit', currentStock: 8, minimumStock: 12 },
  { name: 'Landing light assembly', currentStock: 3, minimumStock: 6 },
  { name: 'Brake pad set', currentStock: 5, minimumStock: 10 },
]
