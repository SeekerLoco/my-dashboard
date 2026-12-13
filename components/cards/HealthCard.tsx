// Health card: skeleton for now. The title links to the /health sub-page; content comes later.
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';

export default function HealthCard() {
  return (
    <Card accent="pink">
      <CardTitle icon="❤️" accent="pink">
        <a href="/health" className="font-semibold hover:underline">
          Health
        </a>
      </CardTitle>
      <a
        href="/health"
        className="mt-3 inline-block text-sm text-sky-300 hover:underline"
      >
        Open Health →
      </a>
      {/* Reserved: health content will go here */}
      <div className="min-h-16" />
    </Card>
  );
}
