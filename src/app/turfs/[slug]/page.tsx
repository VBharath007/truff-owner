import { OwnerPortalDashboard } from '../../../features/owner-workspace/owner-portal';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <OwnerPortalDashboard initialTab="turfs" initialTurfSlug={slug} />;
}
