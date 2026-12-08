"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/dal";
import { zodFail, type FormState } from "@/lib/form-state";

const schema = z.object({
  name: z.string().trim().min(3, "Укажите полное название школы").max(200),
  shortName: z.string().trim().min(2, "Укажите краткое название").max(50),
  address: z.string().trim().min(3, "Укажите адрес").max(300),
  phone: z.string().trim().min(3, "Укажите телефон").max(50),
  email: z.string().trim().email("Некорректный email").max(120),
  hours: z.string().trim().min(3, "Укажите режим работы").max(200),
  description: z.string().trim().min(3, "Укажите описание школы").max(5000),
  director: z.string().trim().max(200).optional().or(z.literal("")),
});

/** Сохраняет данные школы (одна строка, id = 1). Показываются на главной, в «О школе» и в подвале. */
export async function updateSchoolInfo(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return zodFail(parsed.error);
  const { director, ...data } = parsed.data;

  await prisma.schoolInfo.upsert({
    where: { id: 1 },
    update: { ...data, director: director || null },
    create: { id: 1, ...data, director: director || null },
  });
  revalidatePath("/admin/school");
  revalidatePath("/about");
  revalidatePath("/");
  return { ok: "Данные школы сохранены" };
}
