import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
export const metadata: Metadata = { title: 'TuVoz Inglés | Aprende con tu voz', description: 'Aprende inglés con tus conversaciones cotidianas y traduce reuniones en vivo.', icons: { icon: '/tuvoz-icon.svg' } }
export const viewport: Viewport = { themeColor: '#003eb5', colorScheme: 'light' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="es" className="bg-background"><body className={`${geist.variable} font-sans antialiased`}>{children}</body></html> }
