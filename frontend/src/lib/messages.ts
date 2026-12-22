/**
 * All user-facing error texts in one place: ErrorCode → message.
 * Hooks pick the text by code, never by matching server text.
 */
import { ErrorCode } from '../enums';
import { isRecord, readString } from './guards';

/** Generic text per error code. */
export const ERROR_MESSAGE: Record<ErrorCode, string> = {
  PRODUCT_NOT_FOUND: 'Товар не найден. Обновите страницу.',
  SALE_NOT_FOUND: 'Продажа не найдена: возможно, её уже удалили.',
  PURCHASE_NOT_FOUND: 'Поступление не найдено: возможно, его уже удалили.',
  MARKETPLACE_NOT_FOUND: 'Площадка не найдена.',
  LOT_ALREADY_ALLOCATED: 'Партия уже списана в продажи — сначала удалите эти продажи.',
  INSUFFICIENT_STOCK: 'Недостаточно товара на складе на эту дату.',
  VALIDATION_ERROR: 'Проверьте заполнение полей.',
  CONFLICT: 'Операция конфликтует с текущими данными. Обновите страницу.',
  INTERNAL_ERROR: 'Ошибка на сервере. Попробуйте ещё раз.',
  NETWORK_ERROR: 'Нет связи с сервером. Проверьте, что бэкенд запущен (docker compose up).',
  NOT_FOUND: 'Сервис не найден. Проверьте, что бэкенд запущен.',
  UNKNOWN: 'Что-то пошло не так. Попробуйте ещё раз.',
};

/**
 * For business-rule errors the server text is written for the user and carries specifics
 * («не хватает 3 шт»), so it is preferred; for everything else the generic text wins
 * and technical details stay hidden.
 */
const SERVER_TEXT_CODES: ReadonlySet<ErrorCode> = new Set<ErrorCode>([
  ErrorCode.INSUFFICIENT_STOCK,
  ErrorCode.LOT_ALREADY_ALLOCATED,
  ErrorCode.VALIDATION_ERROR,
]);

/** Final user-facing text for an error code and optional server message. */
export function userMessage(code: ErrorCode, serverMessage?: string): string {
  if (serverMessage && SERVER_TEXT_CODES.has(code)) return serverMessage;
  return ERROR_MESSAGE[code];
}

/** Field the error belongs to when the server does not say so explicitly. */
const CODE_FIELD: Partial<Record<ErrorCode, string>> = {
  INSUFFICIENT_STOCK: 'qty',
};

/**
 * Extracts per-field messages from `details`. Accepts `{field, message}` (contract)
 * and FastAPI-style `{loc: [..., field], msg}` entries.
 */
export function fieldErrors(
  code: ErrorCode,
  details: readonly unknown[],
  message: string,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of details) {
    if (!isRecord(d)) continue;
    const loc = Array.isArray(d.loc) ? d.loc.at(-1) : undefined;
    const field = readString(d, 'field') ?? (typeof loc === 'string' ? loc : undefined);
    const text = readString(d, 'message') ?? readString(d, 'msg');
    if (field && text && !out[field]) out[field] = text;
  }
  const fallbackField = CODE_FIELD[code];
  if (fallbackField && !out[fallbackField]) out[fallbackField] = message;
  return out;
}
