import { ACTIVE_BRAND } from './brand-config';

export function BrandAbout() {
  return (
    <details className="brand-about">
      <summary>О программе и бренде</summary>
      <div>
        <img
          src={ACTIVE_BRAND.logoPath}
          alt={`Эмблема «${ACTIVE_BRAND.parentBrandName}»`}
        />
        <span>
          <strong>
            {ACTIVE_BRAND.productName} от {ACTIVE_BRAND.parentBrandName}
          </strong>
          <p>
            Конструктор контроля лексических знаний для школьных учителей
            немецкого языка.
          </p>
        </span>
      </div>
    </details>
  );
}
