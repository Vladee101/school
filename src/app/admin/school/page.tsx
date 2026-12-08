import { requireAdmin } from "@/lib/dal";
import { getSchoolInfo } from "@/lib/public-data";
import { ActionForm } from "@/components/action-form";
import { Field, inputCls } from "@/components/ui";
import { updateSchoolInfo } from "./actions";

export const metadata = { title: "Данные школы" };

export default async function AdminSchoolPage() {
  await requireAdmin();
  const school = await getSchoolInfo();
  return (
    <main className="max-w-2xl">
      <h1 className="mb-2 text-2xl font-bold">Данные школы</h1>
      <p className="mb-4 text-sm text-gray-600">
        Показываются на главной странице, в разделе «О школе» и в подвале сайта. Пока форма не заполнена, действуют значения по умолчанию.
      </p>
      <ActionForm action={updateSchoolInfo} submitLabel="Сохранить">
        <Field label="Полное название"><input name="name" defaultValue={school.name} required className={inputCls} /></Field>
        <Field label="Краткое название" hint="Показывается в шапке сайта"><input name="shortName" defaultValue={school.shortName} required className={inputCls} /></Field>
        <Field label="Адрес"><input name="address" defaultValue={school.address} required className={inputCls} /></Field>
        <Field label="Телефон"><input name="phone" defaultValue={school.phone} required className={inputCls} /></Field>
        <Field label="Email"><input name="email" type="email" defaultValue={school.email} required className={inputCls} /></Field>
        <Field label="Режим работы"><input name="hours" defaultValue={school.hours} required className={inputCls} /></Field>
        <Field label="Директор" hint="Необязательно"><input name="director" defaultValue={school.director ?? ""} className={inputCls} /></Field>
        <Field label="Описание" hint="Абзац на главной странице и в разделе «О школе»">
          <textarea name="description" defaultValue={school.description} required rows={4} className={inputCls} />
        </Field>
      </ActionForm>
    </main>
  );
}
