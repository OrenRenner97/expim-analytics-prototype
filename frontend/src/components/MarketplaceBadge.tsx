/** Marketplace name in its brand colour. */
import { MARKETPLACE_LABEL, isMarketplaceCode } from '../enums';
import ui from './ui.module.css';

/** Props of {@link MarketplaceBadge}. */
export interface MarketplaceBadgeProps {
  code: string | undefined;
  name?: string;
}

/** Coloured marketplace pill. */
export function MarketplaceBadge({ code, name }: MarketplaceBadgeProps) {
  const known = isMarketplaceCode(code);
  const label = name ?? (known ? MARKETPLACE_LABEL[code] : (code ?? '—'));
  return <span className={`${ui.badge} ${known ? ui[code] : ui.none}`}>{label}</span>;
}
