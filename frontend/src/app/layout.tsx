import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Meeting Language Assistant',
  description: 'AI-powered assistant for English business meetings',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <div className="min-h-screen bg-gray-50">
          <nav className="bg-white border-b border-gray-200 px-6 py-3">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <a href="/" className="text-xl font-bold text-gray-900">
                Meeting Assistant
              </a>
              <div className="flex gap-4">
                <a href="/mock" className="text-gray-600 hover:text-gray-900 text-sm font-medium">
                  Mock Meetings
                </a>
                <a href="/profile" className="text-gray-600 hover:text-gray-900 text-sm font-medium">
                  Profile
                </a>
              </div>
            </div>
          </nav>
          <main className="max-w-7xl mx-auto px-6 py-6">{children}</main>
        </div>
      </body>
    </html>
  );
}
