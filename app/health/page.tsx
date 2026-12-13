// Health page: blank skeleton with the standard sub-page header. Content comes later.
import PageHeader from '@/components/PageHeader';

export default function HealthPage() {
  return (
    <main className="min-h-screen text-white p-6">
      <div className="max-w-5xl mx-auto">
        <PageHeader title="Health" icon="❤️" accent="pink" />
      </div>
    </main>
  );
}
