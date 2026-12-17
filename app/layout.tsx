import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ axes: ['opsz'], subsets: ['latin', 'latin-ext'], variable: '--inter' })

export const metadata: Metadata = { title: 'YouTube Insights', description: 'Get the point of a YouTube video without watching it all.' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={inter.variable}><body>{children}</body></html>
}
