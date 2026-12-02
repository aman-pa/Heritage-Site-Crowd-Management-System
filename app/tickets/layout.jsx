import Navbar from '@/components/navigation/Navbar';
import Footer from '@/components/layout/Footer';

export default function TicketsLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-heritage-ivory text-heritage-charcoal selection:bg-heritage-sandstone/30 selection:text-heritage-green">
      <div className="print:hidden">
        <Navbar />
      </div>
      <main className="flex-1">{children}</main>
      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
}
