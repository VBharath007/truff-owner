import { OwnerPortalDashboard } from '../../../features/owner-workspace/owner-portal';

export function generateStaticParams() {
  return [
    { slug: 'madurai-arena-pro' },
    { slug: 'lakeside-box-cricket' },
    { slug: 'smash-point-badminton' },
    { slug: 'ram-settel-court' },
    { slug: 'turf-1' },
    { slug: 'turf-2' },
    { slug: 'turf-3' },
  ];
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <OwnerPortalDashboard initialTab="turfs" initialTurfSlug={slug} />;
}
