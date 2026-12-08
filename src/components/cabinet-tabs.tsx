import Link from "next/link";

/** Ключи вкладок кабинета. У ученика: расписание (по умолчанию), дневник, тестирование, справки. */
export type CabinetTab = "schedule" | "diary" | "testing" | "requests";

const TABS: { key: CabinetTab; label: string }[] = [
  { key: "schedule", label: "Расписание" },
  { key: "diary", label: "Дневник" },
  { key: "testing", label: "Тестирование" },
  { key: "requests", label: "Справки" },
];

/**
 * Вкладки кабинета ученика и панели учителя (ADR-0011). Без клиентского JS — ссылки
 * с URL-параметром tab: без параметра открыта вкладка расписания. Набор вкладок задаёт
 * страница через items (у учителя — расписание и тестирование). Активная вкладка выделена рамкой.
 */
export function CabinetTabs({
  basePath,
  active,
  items = ["schedule", "testing"],
  className = "",
}: {
  basePath: string;
  active: CabinetTab;
  items?: CabinetTab[];
  className?: string;
}) {
  const tabs = TABS.filter((t) => items.includes(t.key));
  return (
    <nav className={`flex flex-wrap gap-2 ${className}`} aria-label="Вкладки кабинета">
      {tabs.map((t) => {
        const isActive = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.key === "schedule" ? basePath : `${basePath}?tab=${t.key}`}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-lg border px-5 py-2 text-sm font-semibold ${
              isActive
                ? "border-blue-600 bg-white text-blue-700"
                : "border-transparent text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
