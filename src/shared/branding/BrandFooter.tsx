import { ACTIVE_BRAND } from './brand-config';

export function BrandFooter() {
  return (
    <footer className="brand-footer">
      <span>{ACTIVE_BRAND.exportSignature}</span>
    </footer>
  );
}
