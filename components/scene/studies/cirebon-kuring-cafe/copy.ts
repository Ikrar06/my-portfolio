/**
 * The words of the scene, as the study writes them: the names of the apps in
 * its table of the four applications, and the four roles its staff tablet is
 * used by. The database is a name and is not translated.
 */
export const DATABASE = 'Supabase'

export const COPY = {
  en: {
    phone: 'Customer Web',
    laptop: 'Owner Dashboard',
    roles: ['Cashier', 'Kitchen', 'Waiter', 'Stock'],
    alt: 'An order leaves the QR code on a guest’s phone and goes through one Supabase database to the cashier, the kitchen and the waiter in turn. Each step shows up at once on the guest’s phone, the staff tablets and the owner’s dashboard, and when the order is served its ingredients come off the stock.',
  },
  id: {
    phone: 'Web Pelanggan',
    laptop: 'Dashboard Pemilik',
    roles: ['Kasir', 'Dapur', 'Pelayan', 'Stok'],
    alt: 'Sebuah pesanan berangkat dari kode QR di ponsel tamu dan melewati satu database Supabase menuju kasir, dapur, lalu pelayan. Setiap langkah langsung tampil di ponsel tamu, tablet staf, dan dashboard pemilik, dan begitu pesanan diantar, bahan-bahannya berkurang dari stok.',
  },
} as const
