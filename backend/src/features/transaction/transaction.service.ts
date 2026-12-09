import { MySql2Database } from 'drizzle-orm/mysql2';
import { exceptions, transactions } from '../../db/schema.js';
import {
    and,
    eq,
    gte,
    inArray,
    isNotNull,
    isNull,
    like,
    lte,
    or,
} from 'drizzle-orm';
import { DateTime } from 'luxon';
import {
    extrapolateRecurrence,
    Recurrence,
    recurrenceFromDb,
    recurrenceToDb,
} from './recurrence.js';
import {
    OccurrenceList,
    OccurrencePage,
    OccurrenceUpdate,
    RecurringTransactionUpdate,
    RecurringTransaction,
    TransactionCreate,
    Occurrence,
    RecurringTransactionListResult,
    RecurringTransactionGet,
    OccurrenceDelete,
    OccurrenceDuplicate,
} from './transaction.schema.js';
import { OmitStrict } from '../../util/types.js';
import { AppError } from '../../util/errors.js';
import { uniqueBy } from '../../util/collections.js';

export class TransactionService {
    private db: MySql2Database;

    constructor(db: MySql2Database) {
        this.db = db;
    }

    /* ———————————————————— Transactions ———————————————————— */

    private async getTransactionById(
        id: number,
        userId: number,
    ): Promise<Transaction | null> {
        return await this.db
            .select()
            .from(transactions)
            .where(
                and(eq(transactions.id, id), eq(transactions.userId, userId)),
            )
            .then((rs) => (rs.length > 0 ? transactionFromDb(rs[0]) : null));
    }

    async createTransaction(
        create: TransactionCreate,
        userId: number,
    ): Promise<number> {
        return await this.db
            .insert(transactions)
            .values({
                userId,
                amount: create.amount,
                categoryId: create.categoryId,
                date: create.date.toJSDate(),
                description: create.description,
                recurrence: create.recurrence
                    ? recurrenceToDb(create.recurrence)
                    : null,
                recurrenceEndsAt: create.recurrence?.endsAt?.toJSDate(),
            })
            .$returningId()
            .then((rs) => rs[0].id);
    }

    /* ———————————————————— Recurring ———————————————————— */

    async getAllRecurringTransactions(
        opts: RecurringTransactionGet,
        userId: number,
    ): Promise<RecurringTransactionListResult> {
        const rows = await this.db
            .select({
                transaction: transactions,
                exception: exceptions,
            })
            .from(transactions)
            .leftJoin(exceptions, eq(transactions.id, exceptions.masterId))
            .where(
                and(
                    eq(transactions.userId, userId),
                    isNotNull(transactions.recurrence),
                    isNull(transactions.recurrenceNextId),
                ),
            );

        const occurrences = expandOccurrences(rows, opts.from, opts.to);
        const totals = calculateTotals(occurrences);

        const txns = rows
            .map((row) => row.transaction)
            .map(transactionFromDb)
            .map(toRecurringTransaction);

        const uniqueTxns = uniqueBy(txns, (t) => t.id);

        return {
            transactions: uniqueTxns,
            totals,
        };
    }

    async updateRecurringTransaction(
        update: RecurringTransactionUpdate,
        userId: number,
    ): Promise<void> {
        const existing = await this.getTransactionById(update.id, userId);

        if (!existing || !existing.recurrence) {
            throw new AppError('NOT_FOUND', 'Recurring transaction not found');
        }

        // FIXME: uses server's UTC, should be client's date
        const clipExistingAt = DateTime.now();

        // Create the new recurring transaction, directly 1 day after
        const nextId = await this.createTransaction(
            {
                date: clipExistingAt.plus({ days: 1 }),
                amount: update.amount ?? existing.amount,
                categoryId:
                    update.categoryId !== undefined
                        ? update.categoryId
                        : existing.categoryId,
                description: update.description ?? existing.description,
                recurrence: update.recurrence ?? existing.recurrence,
            },
            existing.userId,
        );

        // And clip existing recurring transaction today
        await this.db
            .update(transactions)
            .set({
                recurrenceEndsAt: clipExistingAt.toJSDate(),
                recurrenceNextId: nextId,
            })
            .where(eq(transactions.id, existing.id));

        // TODO: decide how to handle future exceptions, if those are even allowed?
    }

    /* ———————————————————— Occurrences ———————————————————— */

    async listOccurrences(
        opts: OccurrenceList,
        userId: number,
    ): Promise<OccurrencePage> {
        const rows = await this.db
            .select({
                transaction: transactions,
                exception: exceptions,
            })
            .from(transactions)
            .leftJoin(exceptions, eq(transactions.id, exceptions.masterId))
            .where(
                and(
                    eq(transactions.userId, userId),
                    // Ensure all transactions don't exist after the time range ends
                    lte(transactions.date, opts.to.toJSDate()),
                    // Ensure recurring transactions don't end before the time range starts
                    or(
                        isNull(transactions.recurrenceEndsAt),
                        gte(
                            transactions.recurrenceEndsAt,
                            opts.from.toJSDate(),
                        ),
                    ),
                    // Ensure non-recurring transactions don't exist before the time range starts
                    or(
                        isNotNull(transactions.recurrence),
                        gte(transactions.date, opts.from.toJSDate()),
                    ),
                    // Filters
                    opts.categoryIds?.length
                        ? inArray(transactions.categoryId, opts.categoryIds)
                        : undefined,
                    opts.search
                        ? like(transactions.description, `%${opts.search}%`)
                        : undefined,
                ),
            );

        const occurrences = expandOccurrences(rows, opts.from, opts.to);

        occurrences.sort(
            (a, b) => b.date.toUnixInteger() - a.date.toUnixInteger(),
        );

        return {
            occurrences: occurrences.slice(
                opts.offset,
                opts.offset + opts.limit,
            ),
            totals: calculateTotals(occurrences),
            count: occurrences.length,
        };
    }

    async updateOccurrence(
        update: OccurrenceUpdate,
        userId: number,
    ): Promise<void> {
        switch (update.ref.kind) {
            case 'single':
                // One-off occurrences can just update the transaction row directly
                const [rs] = await this.db
                    .update(transactions)
                    .set({
                        amount: update.amount,
                        categoryId: update.categoryId,
                        date: update.date?.toJSDate(),
                        description: update.description,
                    })
                    .where(
                        and(
                            eq(transactions.id, update.ref.transactionId),
                            eq(transactions.userId, userId),
                            isNull(transactions.recurrence),
                        ),
                    );

                if (rs.affectedRows === 0) {
                    throw new AppError('NOT_FOUND', 'Occurrence not found');
                }
                break;

            case 'recurring':
                // Create a new exception of the original recurring transaction
                const master = await this.getTransactionById(
                    update.ref.masterId,
                    userId,
                );

                if (!master || !master.recurrence) {
                    throw new AppError('NOT_FOUND', 'Occurrence not found');
                }

                // FIXME: use a transaction here and revert if insert fails due to duplicate PK
                const exceptionId = await this.createTransaction(
                    {
                        // TODO: can remove type cast after DateTime<true> is given
                        date: update.date ?? (update.ref.occursOn as any),
                        amount: update.amount ?? master.amount,
                        categoryId:
                            // Specifically check undefined, since null is a valid option
                            update.categoryId !== undefined
                                ? update.categoryId
                                : master.categoryId,
                        description: update.description ?? master.description,
                        recurrence: null,
                    },
                    userId,
                );

                await this.db.insert(exceptions).values({
                    masterId: master.id,
                    exceptionId,
                    date: update.ref.occursOn.toJSDate(),
                });
                break;
        }
    }

    async duplicateOccurrence(duplicate: OccurrenceDuplicate, userId: number) {
        let transaction: Transaction;

        switch (duplicate.ref.kind) {
            case 'single':
                const single = await this.getTransactionById(
                    duplicate.ref.transactionId,
                    userId,
                );

                if (!single || single.recurrence) {
                    throw new AppError('NOT_FOUND', 'Occurrence not found');
                }

                transaction = single;
                break;

            case 'recurring':
                const master = await this.getTransactionById(
                    duplicate.ref.masterId,
                    userId,
                );

                if (!master || !master.recurrence) {
                    throw new AppError('NOT_FOUND', 'Occurrence not found');
                }

                const occurrences = extrapolateRecurrence(
                    master.recurrence,
                    master.date,
                    duplicate.ref.occursOn,
                    duplicate.ref.occursOn,
                );
                if (occurrences.length === 0) {
                    throw new AppError(
                        'NOT_FOUND',
                        `Recurrence does not occur on ${duplicate.ref.occursOn.toISODate()}`,
                    );
                }

                const exception = await this.db
                    .select()
                    .from(exceptions)
                    .where(
                        and(
                            eq(exceptions.masterId, duplicate.ref.masterId),
                            eq(
                                exceptions.date,
                                duplicate.ref.occursOn.toJSDate(),
                            ),
                        ),
                    );
                if (exception.length !== 0) {
                    throw new AppError(
                        'CONFLICT',
                        `Occurrence on ${duplicate.ref.occursOn.toISODate()} was already updated or deleted`,
                    );
                }

                transaction = {
                    ...master,
                    date: duplicate.ref.occursOn,
                };
                break;
        }

        await this.db.insert(transactions).values({
            amount: transaction.amount,
            categoryId: transaction.categoryId,
            date: transaction.date.toJSDate(),
            description: transaction.description,
            userId,
        });
    }

    async deleteOccurrence(del: OccurrenceDelete, userId: number) {
        switch (del.ref.kind) {
            case 'single': {
                const [rs] = await this.db
                    .delete(transactions)
                    .where(
                        and(
                            eq(transactions.id, del.ref.transactionId),
                            eq(transactions.userId, userId),
                            isNull(transactions.recurrence),
                        ),
                    );

                if (rs.affectedRows === 0) {
                    throw new AppError('NOT_FOUND', 'Occurrence not found');
                }
                break;
            }

            case 'recurring': {
                const master = await this.getTransactionById(
                    del.ref.masterId,
                    userId,
                );
                if (!master || !master.recurrence) {
                    throw new AppError('NOT_FOUND', 'Occurrence not found');
                }

                const [rs] = await this.db.insert(exceptions).ignore().values({
                    masterId: del.ref.masterId,
                    exceptionId: null,
                    date: del.ref.occursOn.toJSDate(),
                });

                if (rs.affectedRows === 0) {
                    throw new AppError(
                        'CONFLICT',
                        `Occurrence on ${del.ref.occursOn.toISODate()} was already updated or deleted`,
                    );
                }
                break;
            }
        }
    }
}

type TransactionDb = typeof transactions.$inferSelect;

type Transaction = OmitStrict<
    TransactionDb,
    'date' | 'recurrence' | 'recurrenceEndsAt'
> & {
    date: DateTime;
    recurrence: Recurrence | null;
};

type TransactionWithExceptionDb = {
    transaction: typeof transactions.$inferSelect;
    exception: typeof exceptions.$inferSelect | null;
};

function transactionFromDb(t: TransactionDb): Transaction {
    const recurrence = t.recurrence
        ? recurrenceFromDb(t.recurrence, t.recurrenceEndsAt ?? undefined)
        : null;

    return {
        id: t.id,
        amount: t.amount,
        categoryId: t.categoryId,
        date: DateTime.fromJSDate(t.date),
        description: t.description,
        recurrence,
        recurrenceNextId: t.recurrenceNextId,
        userId: t.userId,
    };
}

function toRecurringTransaction(t: Transaction): RecurringTransaction {
    if (!t.recurrence) {
        throw new Error('Provided transction is not recurring');
    }

    return {
        id: t.id,
        startsAt: t.date,
        amount: t.amount,
        categoryId: t.categoryId,
        description: t.description,
        recurrence: t.recurrence,
    };
}

function expandOccurrences(
    rows: TransactionWithExceptionDb[],
    from: DateTime,
    to: DateTime,
): Occurrence[] {
    // Classify into txn -> exceptions map (or equivalent)
    type TxnExcEntry = {
        txn: Transaction;
        excs: DateTime[];
    };

    const entries = new Map<number, TxnExcEntry>();

    rows.forEach((row) => {
        const transaction = transactionFromDb(row.transaction);

        if (!entries.has(transaction.id)) {
            entries.set(transaction.id, { txn: transaction, excs: [] });
        }

        if (row.exception) {
            const date = DateTime.fromJSDate(row.exception.date);
            entries.get(transaction.id)!.excs.push(date);
        }
    });

    // Expand into a list of occurrences (not considering exceptions)
    return Array.from(entries.values()).flatMap((entry) => {
        const { txn, excs } = entry;

        if (!txn.recurrence) {
            return [
                {
                    ref: { kind: 'single', transactionId: txn.id },
                    amount: txn.amount,
                    categoryId: txn.categoryId,
                    date: txn.date,
                    description: txn.description,
                    recurringTransactionId: null,
                },
            ];
        }

        const dates = extrapolateRecurrence(
            txn.recurrence,
            txn.date,
            from,
            to,
        ).filter((date) => !excs.some((exc) => exc.equals(date))); // filter exceptions out

        return dates.map<Occurrence>((date) => ({
            ref: { kind: 'recurring', masterId: txn.id, occursOn: date },
            amount: txn.amount,
            categoryId: txn.categoryId,
            date,
            description: txn.description,
            recurringTransactionId: txn.id,
        }));
    });
}

type OccurrenceTotals = {
    net: number;
    income: number;
    expenses: number;
};

function calculateTotals(occurrences: Occurrence[]): OccurrenceTotals {
    const totals = {
        net: 0,
        income: 0,
        expenses: 0,
    } satisfies OccurrenceTotals;

    occurrences.forEach((occ) => {
        totals.net += occ.amount;
        if (occ.amount > 0) {
            totals.income += occ.amount;
        } else {
            totals.expenses += occ.amount;
        }
    });

    return totals;
}
