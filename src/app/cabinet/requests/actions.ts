"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { zodFail, type FormState } from "@/lib/form-state";
import { isRequestType, OPEN_REQUEST_STATUSES } from "@/lib/request-types";

const schema = z.object({
  type: z.string().refine(isRequestType, "Выберите тип документа"),
  comment: z.string().trim().max(1000, "Комментарий: не более 1000 символов").optional().or(z.literal("")),
});

/** Заявка ученика на документ (справка об обучении и т.п.). Обрабатывает администратор в /admin/requests. */
export async function createDocumentRequest(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser(["student"]);
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return zodFail(parsed.error);

  // Защита от спама: не больше пяти одновременно открытых заявок.
  const open = await prisma.documentRequest.count({
    where: { studentId: user.id, status: { in: OPEN_REQUEST_STATUSES } },
  });
  if (open >= 5) return { error: "У вас уже 5 заявок в работе. Дождитесь их обработки." };

  await prisma.documentRequest.create({
    data: { studentId: user.id, type: parsed.data.type, comment: parsed.data.comment || null },
  });
  revalidatePath("/cabinet");
  revalidatePath("/admin/requests");
  return { ok: "Заявка отправлена. Статус отслеживайте на этой вкладке." };
}
