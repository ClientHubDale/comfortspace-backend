/** An error with an HTTP status, turned into a JSON response by errorHandler. */
export default class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}
