import type { Metadata } from 'next';
import ChangelogBoard from '@/components/changelog/ChangelogBoard';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { RELEASES } from '@/lib/changelog';

export const metadata: Metadata = { title: '開發日誌｜Family Hub' };

/** 開發日誌：內容由 npm run changelog 依 commit 歷史產生，頁面只負責顯示 */
export default function ChangelogPage() {
  return (
    <PageShell width="medium">
      <PageHeader title="開發日誌" description={`目前版本 v${RELEASES[0]?.version}・共 ${RELEASES.length} 次更新`} />
      <ChangelogBoard />
    </PageShell>
  );
}
