/** Обратная связь от школы: типы запрашиваемых документов и статусы обработки. */

export const REQUEST_TYPES = [
  "Справка об обучении в школе",
  "Справка о текущей успеваемости",
  "Справка для получения пособия",
  "Копия документа",
  "Другое",
] as const;

export const isRequestType = (v: string): boolean => (REQUEST_TYPES as readonly string[]).includes(v);

export const REQUEST_STATUSES = ["new", "in_progress", "ready", "rejected"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const isRequestStatus = (v: string): v is RequestStatus => (REQUEST_STATUSES as readonly string[]).includes(v);

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  new: "Новая",
  in_progress: "В работе",
  ready: "Готова",
  rejected: "Отклонена",
};

/** Статусы, при которых заявка ещё не закрыта (для ограничения числа одновременных заявок). */
export const OPEN_REQUEST_STATUSES: RequestStatus[] = ["new", "in_progress"];

/** Цвета бейджа статуса (кабинет ученика и админка). */
export const REQUEST_STATUS_BADGE: Record<RequestStatus, string> = {
  new: "bg-yellow-100 text-yellow-800",
  in_progress: "bg-blue-100 text-blue-800",
  ready: "bg-green-100 text-green-800",
  rejected: "bg-gray-200 text-gray-600",
};
