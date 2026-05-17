import { memo } from 'react';
import { MiniBar } from '@/components/UI/MiniBar';
import type { ZipDemographics } from '@/types';

interface Props {
  zip: ZipDemographics;
}

/** Race & ethnicity breakdown chart — used by the sidebar Zip Insights panel. */
function DemographicBarsImpl({ zip }: Props) {
  const rows: Array<{ label: string; key: keyof ZipDemographics; color: string }> = [
    { label: 'White', key: 'pctWhite', color: '#1d4ed8' },
    { label: 'Black', key: 'pctBlack', color: '#b45309' },
    { label: 'Hispanic', key: 'pctHispanic', color: '#be123c' },
    { label: 'Asian', key: 'pctAsian', color: '#047857' },
    { label: 'Native', key: 'pctNative', color: '#a16207' },
    { label: 'Multiracial', key: 'pctMultiracial', color: '#a21caf' },
    { label: 'Other', key: 'pctOther', color: '#475569' },
  ];

  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <MiniBar
          key={r.key}
          label={r.label}
          value={Number(zip[r.key]) || 0}
          color={r.color}
        />
      ))}
    </div>
  );
}

export const DemographicBars = memo(DemographicBarsImpl);
