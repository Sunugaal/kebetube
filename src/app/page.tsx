import AppShell from '@/components/AppShell';
import HomeFeed from '@/components/HomeFeed';

export const dynamic = 'force-dynamic';

export default async function RootPage() {
  return (
    <AppShell>
      <HomeFeed />
    </AppShell>
  );
}
