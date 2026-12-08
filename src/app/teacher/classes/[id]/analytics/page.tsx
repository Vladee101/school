import Link from "next/link";
import { prisma } from "@/lib/db";
import { cardCls } from "@/components/ui";
import { getAccessibleClass, requireStaff } from "@/lib/teacher-access";
import { average, formatAverage, gradeDistribution, GRADE_VALUES } from "@/lib/grades";

export const metadata = { title: "Успеваемость класса" };

/** Аналитика успеваемости по оценкам электронного дневника. Доступна классному руководителю (свой класс) и администратору. */
export default async function ClassAnalyticsPage({ params }: PageProps<"/teacher/classes/[id]/analytics">) {
  const user = await requireStaff();
  const cls = await getAccessibleClass(user, Number((await params).id));

  const [roster, grades] = await Promise.all([
    prisma.studentClass.findMany({
      where: { classId: cls.id },
      include: { student: { select: { id: true, fullName: true } } },
    }),
    prisma.grade.findMany({
      where: { scheduleEntry: { classId: cls.id } },
      include: { student: { select: { id: true } }, scheduleEntry: { select: { subject: true } } },
    }),
  ]);

  const all = grades.map((g) => g.value);
  const dist = gradeDistribution(all);

  const bySubject = new Map<string, number[]>();
  for (const g of grades) {
    const subject = g.scheduleEntry.subject;
    bySubject.set(subject, [...(bySubject.get(subject) ?? []), g.value]);
  }
  const subjects = [...bySubject]
    .map(([subject, values]) => ({ subject, count: values.length, avg: average(values) }))
    .sort((a, b) => a.subject.localeCompare(b.subject, "ru"));

  const valuesByStudent = new Map<number, number[]>();
  for (const g of grades) valuesByStudent.set(g.student.id, [...(valuesByStudent.get(g.student.id) ?? []), g.value]);
  const students = roster
    .map((l) => {
      const values = valuesByStudent.get(l.student.id) ?? [];
      return { id: l.student.id, name: l.student.fullName, count: values.length, avg: average(values) };
    })
    // Сначала отстающие (низкий средний балл), ученики без оценок — в конце.
    .sort((a, b) => (a.avg ?? Infinity) - (b.avg ?? Infinity) || a.name.localeCompare(b.name, "ru"));

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <div>
        <Link href={`/teacher/classes/${cls.id}`} className="text-sm text-blue-700 hover:underline">← Класс {cls.name}</Link>
        <h1 className="mt-2 text-2xl font-bold">Успеваемость: класс {cls.name}, {cls.academicYear}</h1>
      </div>

      {grades.length === 0 ? (
        <div className={cardCls}>
          <p className="text-gray-600">Оценок пока нет. Они появятся после того, как учителя выставят их в журнале урока.</p>
        </div>
      ) : (
        <>
          <section className={cardCls}>
            <h2 className="mb-3 text-lg font-semibold">Сводка</h2>
            <dl className="mb-5 grid grid-cols-3 gap-3 text-center">
              <div><dt className="text-xs text-gray-500">Учеников</dt><dd className="text-2xl font-bold text-blue-900">{roster.length}</dd></div>
              <div><dt className="text-xs text-gray-500">Оценок выставлено</dt><dd className="text-2xl font-bold text-gray-700">{grades.length}</dd></div>
              <div><dt className="text-xs text-gray-500">Средний балл</dt><dd className="text-2xl font-bold text-emerald-700">{formatAverage(average(all))}</dd></div>
            </dl>
            <h3 className="mb-2 text-sm font-semibold">Распределение оценок</h3>
            <ul className="space-y-2">
              {GRADE_VALUES.map((v) => (
                <li key={v}>
                  <div className="mb-1 flex justify-between text-sm"><span>Оценка {v}</span><span className="tabular-nums">{dist[v]}</span></div>
                  <div className="h-3 overflow-hidden rounded-full bg-gray-200" role="img" aria-label={`Оценка ${v}: ${dist[v]}`}>
                    <div className="h-full bg-blue-500" style={{ width: `${(dist[v] / grades.length) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className={cardCls}>
            <h2 className="mb-3 text-lg font-semibold">По предметам</h2>
            <table className="w-full text-left text-sm">
              <thead className="text-gray-600">
                <tr><th className="py-2 pr-3">Предмет</th><th className="py-2 pr-3">Оценок</th><th className="py-2">Средний балл</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {subjects.map((s) => (
                  <tr key={s.subject}>
                    <td className="py-2 pr-3 font-medium">{s.subject}</td>
                    <td className="py-2 pr-3 tabular-nums">{s.count}</td>
                    <td className="py-2 tabular-nums">{formatAverage(s.avg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className={cardCls}>
            <h2 className="mb-3 text-lg font-semibold">По ученикам</h2>
            <p className="mb-3 text-xs text-gray-500">Сначала — ученики с низким средним баллом.</p>
            <table className="w-full text-left text-sm">
              <thead className="text-gray-600">
                <tr><th className="py-2 pr-3">Ученик</th><th className="py-2 pr-3">Оценок</th><th className="py-2">Средний балл</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-3 font-medium">{s.name}</td>
                    <td className="py-2 pr-3 tabular-nums">{s.count}</td>
                    <td className={`py-2 tabular-nums ${s.avg !== null && s.avg < 3 ? "font-semibold text-red-700" : ""}`}>
                      {formatAverage(s.avg)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </main>
  );
}
