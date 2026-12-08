type AppErrorCode = 'NOT_FOUND' | 'CONFLICT' | 'BAD_REQUEST';

export class AppError extends Error {
    code: AppErrorCode;

    constructor(code: AppErrorCode, message?: string) {
        super(message);
        this.code = code;
    }

    toHttpStatus(): number {
        switch (this.code) {
            case 'NOT_FOUND':
                return 404;
            case 'CONFLICT':
                return 409;
            case 'BAD_REQUEST':
                return 400;
        }
    }
}
