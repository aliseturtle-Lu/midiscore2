export class FileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileError';
  }
}

export class EmptyFileError extends FileError {
  constructor() {
    super('File is empty');
    this.name = 'EmptyFileError';
  }
}

export class InvalidFileTypeError extends FileError {
  constructor(fileName: string) {
    super(`Invalid file type: ${fileName}. Please upload a MIDI file (.mid or .midi)`);
    this.name = 'InvalidFileTypeError';
  }
}

export class FileTooLargeError extends FileError {
  constructor(size: number, maxSize: number) {
    super(`File too large: ${(size / 1024 / 1024).toFixed(2)}MB. Maximum size is ${(maxSize / 1024 / 1024).toFixed(2)}MB`);
    this.name = 'FileTooLargeError';
  }
}

export class MidiParseError extends FileError {
  constructor(message: string) {
    super(`Failed to parse MIDI file: ${message}`);
    this.name = 'MidiParseError';
  }
}

export class ConversionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConversionError';
  }
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024;