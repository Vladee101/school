"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/dal";
import { isRequestStatus } from "@/lib/request-types";

/** Меняет статус заявки и ответ школы (виден ученику в кабинете). */
export async function updateDocumentRequest(id: number, formData: FormData) {
  await requireAdmin();
  const status = String(formData.get("status") ?? "");
  if (!isRequestStatus(status)) return;
  const adminComment = String(formData.get("adminComment") ?? "").trim().slice(0, 500);
  await prisma.documentRequest.updateMany({
    where: { id },
    data: { status, adminComment: adminComment || null },
  });
  revalidatePath("/admin/requests");
  revalidatePath("/cabinet");
}
