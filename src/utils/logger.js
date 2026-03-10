/**
 * Simple logging utility with timestamps and log levels
 */

class Logger {
  static INFO = 'INFO';
  static WARN = 'WARN';
  static ERROR = 'ERROR';

  static log(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [${level}] ${message}`;

    if (data) {
      console.log(logMessage, data);
    } else {
      console.log(logMessage);
    }
  }

  static info(message, data = null) {
    this.log(this.INFO, message, data);
  }

  static warn(message, data = null) {
    this.log(this.WARN, message, data);
  }

  static error(message, data = null) {
    this.log(this.ERROR, message, data);
  }
}

module.exports = Logger;
