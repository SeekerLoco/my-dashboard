// Markets page: new sub-page reached from the Markets card title; blank for now apart from the header and back link.
import PageHeader from '@/components/PageHeader';

export default function MarketsPage() {
  return (
    <main className="min-h-screen text-white p-6">
      <PageHeader title="Markets" icon="📈" accent="green" />
    </main>
  );
}
