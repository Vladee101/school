import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { TYPE_NAMES } from "@/lib/klimov";
import { formatDateTime, formatShortDate } from "@/lib/format";
import { cardCls, Field, inputCls } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { ScheduleView, type ScheduleRow } from "@/components/schedule-view";
import { CabinetTabs, type CabinetTab } from "@/components/cabinet-tabs";
import { moscowToday } from "@/lib/schedule";
import { average, formatAverage } from "@/lib/grades";
import { REQUEST_STATUS_BADGE, REQUEST_STATUS_LABELS, REQUEST_TYPES } from "@/lib/request-types";
import { createDocumentRequest } from "./requests/actions";
import { logout } from "../logout-action";

export const metadata = { title: "Личный кабинет" };

export default async function CabinetPage({ searchParams }: PageProps<"/cabinet">) {
  const user = await requireUser(["student"]);
  const sp = await searchParams;
  const view = { day: typeof sp.day === "string" ? sp.day : undefined, week: typeof sp.week === "string" ? sp.week : undefined };
  const tab: CabinetTab = sp.tab === "diary" || sp.tab === "testing" || sp.tab === "requests" ? sp.tab : "schedule"; // без параметра — вкладка расписания
  const today = moscowToday();
  const [studentClass, results] = await Promise.all([
    prisma.studentClass.findUnique({ where: { studentId: user.id }, include: { class: true } }),
    prisma.testResult.findMany({
      where: { studentId: user.id },
      orderBy: { completedAt: "desc" },
      include: { dominant: { include: { type: true } } },
    }),
  ]);
  const last = results[0];
  const dominantNames = (r: (typeof results)[number]) => r.dominant.map((d) => TYPE_NAMES[d.type.code]).join("; ");

  const [diaryGrades, requests] = await Promise.all([
    tab === "diary"
      ? prisma.grade.findMany({
          where: { studentId: user.id },
          include: { scheduleEntry: { select: { subject: true } } },
          orderBy: [{ date: "desc" }, { id: "desc" }],
        })
      : Promise.resolve([]),
    tab === "requests"
      ? prisma.documentRequest.findMany({ where: { studentId: user.id }, orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
  ]);

  // Дневник: оценки, сгруппированные по предметам (внутри — от новых к старым).
  const diaryBySubject = new Map<string, { values: number[]; items: { id: number; date: Date; value: number }[] }>();
  for (const g of diaryGrades) {
    const subject = g.scheduleEntry.subject;
    const row = diaryBySubject.get(subject) ?? { values: [], items: [] };
    row.values.push(g.value);
    row.items.push(g);
    diaryBySubject.set(subject, row);
  }
  const diarySubjects = [...diaryBySubject].sort((a, b) => a[0].localeCompare(b[0], "ru"));

  let scheduleRows: ScheduleRow[] | null = null; // null — не удалось получить данные (UC-01 A3)
  if (studentClass) {
    try {
      const entries = await prisma.scheduleEntry.findMany({
        where: { classId: studentClass.classId, academicYear: studentClass.class.academicYear },
        include: { teacher: { select: { fullName: true } } },
        orderBy: [{ dayOfWeek: "asc" }, { lessonNumber: "asc" }],
      });
      scheduleRows = entries.map((e) => ({
        id: e.id,
        dayOfWeek: e.dayOfWeek,
        lessonNumber: e.lessonNumber,
        subject: e.subject,
        teacherName: e.teacherName,
        room: e.room,
        teacherLabel: e.teacher?.fullName ?? null,
      }));
    } catch {
      scheduleRows = null;
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{user.fullName}</h1>
          <p className="text-gray-600">{studentClass ? `Класс ${studentClass.class.name}, ${studentClass.academicYear}` : "Класс не назначен"}</p>
        </div>
        <form action={logout}><button className="text-sm text-blue-700 hover:underline">Выйти</button></form>
      </div>

      <CabinetTabs basePath="/cabinet" active={tab} items={["schedule", "diary", "testing", "requests"]} />

      {tab === "schedule" && studentClass && (
        <section>
          {scheduleRows === null && (
            <div className={cardCls}>
              <p className="text-gray-600">Не удалось получить расписание. Попробуйте ещё раз позже.</p>
            </div>
          )}
          {scheduleRows !== null && scheduleRows.length === 0 && (
            <div className={cardCls}>
              <p className="text-gray-600">Расписание пока не добавлено.</p>
            </div>
          )}
          {scheduleRows !== null && scheduleRows.length > 0 && (
            <ScheduleView
              rows={scheduleRows}
              basePath="/cabinet"
              subtitle={`Класс ${studentClass.class.name}`}
              params={view}
              todayIso={today}
            />
          )}
        </section>
      )}

      {tab === "diary" && (
        <section className="space-y-4">
          {diaryGrades.length === 0 ? (
            <div className={cardCls}>
              <p className="text-gray-600">Оценок пока нет. Они появятся, когда учителя выставят их в журнале урока.</p>
            </div>
          ) : (
            <>
              <div className={cardCls}>
                <p className="text-sm text-gray-500">Средний балл по всем предметам</p>
                <p className="text-3xl font-bold text-blue-900">{formatAverage(average(diaryGrades.map((g) => g.value)))}</p>
              </div>
              {diarySubjects.map(([subject, row]) => (
                <div key={subject} className={cardCls}>
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-semibold">{subject}</h2>
                    <span className="text-sm text-gray-600">средний балл: <b>{formatAverage(average(row.values))}</b></span>
                  </div>
                  <ul className="flex flex-wrap gap-2">
                    {row.items.map((g) => (
                      <li key={g.id} className="rounded-lg bg-gray-50 px-2.5 py-1 text-sm">
                        <span className="text-gray-500">{formatShortDate(g.date)}</span> · <b>{g.value}</b>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </>
          )}
        </section>
      )}

      {tab === "testing" && (
        <>
          <section className={cardCls}>
            <h2 className="text-lg font-semibold">Профориентационный тест</h2>
            {last ? (
              <>
                <p className="mt-1 text-sm text-gray-600">Последнее прохождение: {formatDateTime(last.completedAt)}</p>
                <p className="mt-1">Преобладает: <b>{dominantNames(last)}</b></p>
              </>
            ) : (
              <p className="mt-1 text-gray-600">Вы ещё не проходили тест. Он состоит из 20 пар утверждений, в каждой нужно выбрать один вариант.</p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/cabinet/test" className="rounded bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">
                {last ? "Пройти тест ещё раз" : "Пройти тест"}
              </Link>
              {last && <Link href={`/cabinet/results/${last.id}`} className="rounded border border-gray-300 bg-white px-4 py-2 hover:bg-gray-50">Открыть результат</Link>}
            </div>
          </section>

          <section className={cardCls}>
            <h2 className="mb-2 text-lg font-semibold">История результатов</h2>
            {results.length === 0 ? (
              <p className="text-sm text-gray-500">Завершённых прохождений пока нет.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {results.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <span>
                      <span className="text-gray-500">{formatDateTime(r.completedAt)}</span>
                      <br />
                      {dominantNames(r)}
                    </span>
                    <Link href={`/cabinet/results/${r.id}`} className="text-blue-700 hover:underline">Подробнее</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {tab === "requests" && (
        <>
          <section className={cardCls}>
            <h2 className="text-lg font-semibold">Запросить документ</h2>
            <p className="mt-1 mb-4 text-sm text-gray-600">
              Например, справку об обучении в школе. Заявку обработает администратор, статус появится в списке ниже.
            </p>
            <ActionForm action={createDocumentRequest} submitLabel="Отправить заявку">
              <Field label="Тип документа">
                <select name="type" defaultValue={REQUEST_TYPES[0]} className={inputCls}>
                  {REQUEST_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Комментарий" hint="Необязательно: уточните, для чего нужен документ">
                <textarea name="comment" rows={3} className={inputCls} />
              </Field>
            </ActionForm>
          </section>

          <section className={cardCls}>
            <h2 className="mb-2 text-lg font-semibold">Мои заявки</h2>
            {requests.length === 0 ? (
              <p className="text-sm text-gray-500">Заявок пока нет.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {requests.map((r) => (
                  <li key={r.id} className="py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b>{r.type}</b>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${REQUEST_STATUS_BADGE[r.status]}`}>
                        {REQUEST_STATUS_LABELS[r.status]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-gray-500">Отправлена {formatDateTime(r.createdAt)}</p>
                    {r.comment && <p className="mt-1 text-gray-600">Комментарий: {r.comment}</p>}
                    {r.adminComment && <p className="mt-1 rounded bg-blue-50 px-2 py-1 text-blue-900">Ответ школы: {r.adminComment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
