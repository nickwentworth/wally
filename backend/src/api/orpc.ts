import { ORPCError, os, Router } from '@orpc/server';
import { UserService } from '../features/auth/user.service.js';
import { User } from '../features/auth/user.schema.js';
import { SessionService } from '../features/auth/session.service.js';
import { TransactionService } from '../features/transaction/transaction.service.js';
import { CategoryService } from '../features/category/category.service.js';
import { ResponseHeadersPluginContext } from '@orpc/server/plugins';
import { AppError } from '../util/errors.js';

export type Services = {
    user: UserService;
    session: SessionService;
    transaction: TransactionService;
    category: CategoryService;
};

type ApiBaseContext = ResponseHeadersPluginContext & {
    services: Services;
    user: User | null;
    cookies: Record<string, string>;
};

export const apiBase = os.$context<ApiBaseContext>().use(async ({ next }) => {
    try {
        return await next();
    } catch (err) {
        if (err instanceof AppError) {
            throw new ORPCError(err.code, {
                status: err.toHttpStatus(),
                message: err.message,
                cause: err,
            });
        } else {
            throw err;
        }
    }
});

export type ApiRouter = Router<any, ApiBaseContext>;

export const publicProcedure = apiBase;

export const authedProcedure = publicProcedure.use(
    async ({ context, next }) => {
        if (!context.user) {
            throw new ORPCError('UNAUTHORIZED');
        }

        return next({
            context: {
                ...context,
                user: context.user,
            },
        });
    },
);
