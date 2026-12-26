// field — назва поля форми, біля якого показати повідомлення
export class ApiError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = 'ApiError';
    this.field = field;
  }
}
