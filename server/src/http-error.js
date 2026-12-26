// field — назва поля форми, біля якого клієнт покаже повідомлення
export class HttpError extends Error {
  constructor(status, message, field = null) {
    super(message);
    this.status = status;
    this.field = field;
  }
}
