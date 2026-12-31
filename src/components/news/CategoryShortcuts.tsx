import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { CategoryShortcut } from "@/config/navigation";

export function CategoryShortcuts({ items }: { items: CategoryShortcut[] }) {
  return (
    <div className="cat-shortcuts-wrap">
      <div className="cat-shortcuts-head">
        <span className="cat-shortcuts-label">Editorial Desks</span>
        <span className="cat-shortcuts-rule" aria-hidden="true" />
      </div>
      <ul className="cat-grid" aria-label="Browse editorial desks">
        {items.map((c, idx) => (
          <li key={c.slug}>
            <Link href={`/category/${c.slug}`} className="cat-card">
              <div className="cat-card__top">
                <span className="cat-card__num" aria-hidden="true">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="cat-card__icon" aria-hidden="true">
                  <Icon name={c.icon} size={17} />
                </span>
              </div>
              <span className="cat-card__name">{c.name}</span>
              <span className="cat-card__desc">{c.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
