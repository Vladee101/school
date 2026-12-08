import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { btnCls, cardCls, inputCls } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { requireStaff } from "@/lib/teacher-access";
import { isIsoDate, lessonTime, moscowToday } from "@/lib/schedule";
import { GRADE_VALUES } from "@/lib/grades";
import { DAY_NAMES, formatShortDate } from "@/lib/format";
import { saveGrades } from "./actions";

export const metadata = { title: "Журнал урока" };

const dateOf = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

export default async function LessonPage({ params, searchParams }: PageProps<"/teacher/lessons/[id]">) {
  const user = await requireStaff();
  const entryId = Number((await params).id);
  if (!Number.isInteger(entryId) || entryId <= 0) notFound();
  const sp = await searchParams;
  const date = isIsoDate(sp.date) ? sp.date : moscowToday();

  const entry = await prisma.scheduleEntry.findUnique({
    where: { id: entryId },
    include: { class: true, teacher: { select: { fullName: true } } },
  });
  if (!entry) notFound();

  // Учитель работает только со своими уроками (чужой неотличим от несуществующего);
  // администратор — просмотр, как и в остальной панели учителя.
  const canEdit = user.role === "teacher" && entry.teacherId === user.id;
  if (user.role === "teacher" && !canEdit) notFound();

  const roster = await prisma.studentClass.findMany({
    where: { classId: entry.classId },
    include: { student: { select: { id: true, fullName: true } } },
  });
  const students = roster.map((l) => l.student).sort((a, b) => a.fullName.localeCompare(b.fullName, "ru"));

  const grades = await prisma.grade.findMany({ where: { scheduleEntryId: entry.id, date: dateOf(date) } });
  const byStudent = new Map(grades.map((g) => [g.studentId, g.value]));

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <div>
        <Link href="/teacher" className="text-sm text-blue-700 hover:underline">← Расписание</Link>
        <h1 className="mt-2 text-2xl font-bold">{entry.subject}</h1>
        <p className="text-sm text-gray-600">
          Класс {entry.class.name} · {DAY_NAMES[entry.dayOfWeek]}, урок {entry.lessonNumber}
          {lessonTime(entry.lessonNumber) && ` (${lessonTime(entry.lessonNumber)})`}
          {entry.teacher && ` · ${entry.teacher.fullName}`}
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-2 text-sm">
        <label className="flex flex-col gap-1">
          Дата занятия
          <input type="date" name="date" defaultValue={date} className={inputCls} />
        </label>
        <button className={btnCls}>Показать</button>
        <span className="py-2 text-gray-500">Журнал за {formatShortDate(dateOf(date))}</span>
      </form>

      {students.length === 0 ? (
        <div className={cardCls}><p className="text-gray-600">В классе нет учеников.</p></div>
      ) : !canEdit ? (
        <section className={cardCls}>
          <p className="mb-3 text-sm text-gray-500">Режим просмотра: оценки выставляет учитель, ведущий урок.</p>
          <ul className="divide-y divide-gray-100">
            {students.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                <span>{s.fullName}</span>
                <b>{byStudent.get(s.id) ?? "—"}</b>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <ActionForm action={saveGrades.bind(null, entry.id, date)} submitLabel="Сохранить оценки">
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr><th className="p-3">Ученик</th><th className="w-32 p-3">Оценка</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-medium">{s.fullName}</td>
                    <td className="p-3">
                      <select name={`g_${s.id}`} defaultValue={byStudent.get(s.id) ?? ""} className={inputCls}>
                        <option value="">—</option>
                        {GRADE_VALUES.map((v) => <option key={v} value={v}>{v}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500">Повторное сохранение за ту же дату перезаписывает оценку. Пустое значение удаляет её.</p>
        </ActionForm>
      )}
    </main>
  );
}
