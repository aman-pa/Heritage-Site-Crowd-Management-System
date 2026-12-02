import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { LanguageProvider } from '@/context/LanguageContext';

export const metadata = {
  title: "ANVAYA – Where Heritage Connects Generations | Smart Tourism Platform",
  description:
    "ANVAYA is an intelligent heritage tourism platform that helps visitors discover India's historic destinations, book tickets and explore real-time crowd information.",
  keywords: [
    'ANVAYA',
    'heritage tourism',
    'India monuments',
    'smart tourism',
    'crowd management',
    'heritage sites',
    'taj mahal',
    'red fort',
    'qutub minar',
    'hampi',
    'sun temple',
    'ajanta caves',
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-heritage-ivory text-heritage-charcoal min-h-screen flex flex-col antialiased selection:bg-heritage-sandstone/30 selection:text-heritage-green font-sans">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('anvaya_theme');if(t==='dark'){document.documentElement.classList.add('dark');}var l=localStorage.getItem('anvaya_language');if(l){document.documentElement.lang=l;}}catch(e){}})();`,
          }}
        />
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>{children}</AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
