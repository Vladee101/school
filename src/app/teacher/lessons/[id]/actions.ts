"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { isGradeValue } from "@/lib/grades";
import { isIsoDate } from "@/lib/schedule";
import type { FormState } from "@/lib/form-state";

/**
 * Сохраняет оценки урока за дату. Выставлять может только учитель, которому назначен урок
 * (администратор смотрит журнал без права редактирования). Пустое значение — удалить оценку.
 */
export async function saveGrades(entryId: number, date: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser(["teacher"]);
  if (!isIsoDate(date)) return { error: "Некорректная дата" };
  const entry = await prisma.scheduleEntry.findUnique({ where: { id: entryId } });
  if (!entry || entry.teacherId !== user.id) return { error: "Урок не найден" };

  const roster = await prisma.studentClass.findMany({ where: { classId: entry.classId }, select: { studentId: true } });
  const day = new Date(`${date}T00:00:00.000Z`);
  const ops = [];
  for (const { studentId } of roster) {
    const raw = formData.get(`g_${studentId}`);
    if (raw === null) continue;
    const s = String(raw);
    if (s === "") {
      ops.push(prisma.grade.deleteMany({ where: { studentId, scheduleEntryId: entry.id, date: day } }));
      continue;
    }
    const value = Number(s);
    if (!isGradeValue(value)) return { error: "Оценка должна быть целым числом от 2 до 5" };
    ops.push(
      prisma.grade.upsert({
        where: { studentId_scheduleEntryId_date: { studentId, scheduleEntryId: entry.id, date: day } },
        update: { value, teacherId: user.id },
        create: { studentId, scheduleEntryId: entry.id, date: day, value, teacherId: user.id },
      }),
    );
  }
  await prisma.$transaction(ops);

  revalidatePath(`/teacher/lessons/${entry.id}`);
  revalidatePath(`/teacher/classes/${entry.classId}/analytics`);
  revalidatePath("/cabinet"); // дневник ученика
  return { ok: "Оценки сохранены" };
}
