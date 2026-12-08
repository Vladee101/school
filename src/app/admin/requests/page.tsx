import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/dal";
import { btn2Cls, inputCls } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import {
  isRequestStatus,
  REQUEST_STATUS_BADGE,
  REQUEST_STATUS_LABELS,
  REQUEST_STATUSES,
} from "@/lib/request-types";
import { updateDocumentRequest } from "./actions";

export const metadata = { title: "Обращения" };

export default async function AdminRequestsPage({ searchParams }: PageProps<"/admin/requests">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter = typeof sp.status === "string" && isRequestStatus(sp.status) ? sp.status : undefined;

  const [requests, grouped] = await Promise.all([
    prisma.documentRequest.findMany({
      where: filter ? { status: filter } : {},
      orderBy: [{ createdAt: "desc" }],
      include: { student: { select: { fullName: true, studentClass: { include: { class: true } } } } },
    }),
    prisma.documentRequest.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const countBy = new Map(grouped.map((g) => [g.status, g._count._all]));
  const total = grouped.reduce((sum, g) => sum + g._count._all, 0);

  return (
    <main>
      <h1 className="mb-4 text-2xl font-bold">Обращения учеников</h1>

      <nav className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/requests"
          className={`rounded-full border px-3 py-1 ${!filter ? "border-blue-600 font-semibold text-blue-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
        >
          Все ({total})
        </Link>
        {REQUEST_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/requests?status=${s}`}
            className={`rounded-full border px-3 py-1 ${filter === s ? "border-blue-600 font-semibold text-blue-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
          >
            {REQUEST_STATUS_LABELS[s]} ({countBy.get(s) ?? 0})
          </Link>
        ))}
      </nav>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr><th className="p-3">Ученик</th><th className="p-3">Заявка</th><th className="p-3">Статус и ответ</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {requests.map((r) => (
              <tr key={r.id} className="align-top">
                <td className="p-3">
                  <div className="font-medium">{r.student.fullName}</div>
                  <div className="text-gray-500">{r.student.studentClass ? `Класс ${r.student.studentClass.class.name}` : "Класс не назначен"}</div>
                </td>
                <td className="p-3">
                  <div className="font-medium">{r.type}</div>
                  {r.comment && <div className="mt-0.5 text-gray-600">{r.comment}</div>}
                  <div className="mt-0.5 text-gray-500">{formatDateTime(r.createdAt)}</div>
                </td>
                <td className="p-3">
                  <form action={updateDocumentRequest.bind(null, r.id)} className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${REQUEST_STATUS_BADGE[r.status]}`}>
                      {REQUEST_STATUS_LABELS[r.status]}
                    </span>
                    <select name="status" defaultValue={r.status} className={`${inputCls} w-auto`}>
                      {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{REQUEST_STATUS_LABELS[s]}</option>)}
                    </select>
                    <input name="adminComment" defaultValue={r.adminComment ?? ""} placeholder="Ответ ученику (необязательно)" className={`${inputCls} min-w-56 flex-1`} />
                    <button className={btn2Cls}>Сохранить</button>
                  </form>
                </td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr><td colSpan={3} className="p-6 text-center text-gray-500">Обращений нет</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
