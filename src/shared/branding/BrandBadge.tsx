import { ACTIVE_BRAND } from './brand-config';

export function BrandBadge({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand-badge${compact ? ' compact' : ''}`}>
      <img
        src={ACTIVE_BRAND.logoPath}
        alt={`Логотип «${ACTIVE_BRAND.parentBrandName}»`}
      />
      <span>
        <small>от</small>
        <strong>{ACTIVE_BRAND.parentBrandName}</strong>
      </span>
    </div>
  );
}
