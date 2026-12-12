import { useCategories } from '../../lib/categories';
import {
    formatDollar,
    Occurrence,
    useOccurrenceDelete,
    useOccurrenceDuplicate,
    useOccurrenceUpdate,
} from '../../lib/transactions';
import { CategoryChip } from '../category/CategoryChip';
import { CategorySelect } from '../inputs/CategorySelect';
import { Editable } from '../inputs/Editable';
import { TxnAmountInput } from '../inputs/TxnAmountInput';
import { Button, Icon, Popover, TableCell, TableRow } from '../common';
import { PopoverContainer } from '../common/PopoverContainer';
import { buildClass } from '../../lib/utils';

type OccurrenceRowProps = {
    occurrence: Occurrence;
};

export function OccurrenceRow(props: OccurrenceRowProps) {
    const { mutate: updateOccurrence } = useOccurrenceUpdate();
    const { mutate: duplicateOccurrence } = useOccurrenceDuplicate();
    const { mutate: deleteOccurrence } = useOccurrenceDelete();

    const { data: categories } = useCategories();

    const fetchCategory = (categoryId: number | null) => {
        return categories?.find((c) => c.id === categoryId);
    };

    return (
        <TableRow className='group'>
            <TableCell>
                <Editable
                    value={props.occurrence.date}
                    wrap={(outlet) => (
                        <div className='h-full flex items-center px-3'>
                            {outlet}
                        </div>
                    )}
                    display={(date) => <span>{date}</span>}
                    input={(date, setDate) => (
                        <input
                            className='w-full outline-0'
                            type='date'
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                        />
                    )}
                    onCommit={(date) =>
                        updateOccurrence({
                            ref: props.occurrence.ref,
                            date,
                        })
                    }
                />
            </TableCell>

            <TableCell>
                <Editable
                    value={props.occurrence.categoryId}
                    display={(catId) => {
                        const category = fetchCategory(catId);
                        return category ? (
                            <div className='px-2'>
                                <CategoryChip category={category} />
                            </div>
                        ) : (
                            <p className='px-3'>&ndash;</p>
                        );
                    }}
                    input={(catId, _, commit) => (
                        <CategorySelect
                            selectedId={catId ?? undefined}
                            onSelect={(category) => commit(category.id)}
                            contained
                        />
                    )}
                    onCommit={(catId) =>
                        updateOccurrence({
                            ref: props.occurrence.ref,
                            categoryId: catId,
                        })
                    }
                />
            </TableCell>

            <TableCell align='right'>
                <Editable
                    value={props.occurrence.amount}
                    display={(amt) => (
                        <p className='px-3 text-right'>{formatDollar(amt)}</p>
                    )}
                    input={(amt, setAmt) => (
                        <TxnAmountInput
                            amount={amt}
                            setAmount={setAmt}
                            size='sm'
                            contained
                        />
                    )}
                    onCommit={(amount) =>
                        updateOccurrence({
                            ref: props.occurrence.ref,
                            amount,
                        })
                    }
                />
            </TableCell>

            <TableCell>
                <Editable
                    value={props.occurrence.description}
                    wrap={(outlet) => (
                        <div className='h-full flex items-center gap-2 pl-3 pr-1'>
                            {props.occurrence.recurringTransactionId && (
                                <span
                                    className={buildClass(
                                        'h-6 bg-cream-100 border border-cream-200',
                                        'px-1.5 inline-flex items-center gap-1 rounded-full',
                                    )}
                                >
                                    <Icon icon='repeat' size={12} />
                                </span>
                            )}

                            {outlet}

                            {/* FIXME: now that display wraps a button, this throws an error */}
                            <Popover
                                trigger={(args) => (
                                    <Button
                                        variant='outline'
                                        className={buildClass(
                                            'ml-auto group-hover:visible',
                                            [!args.isOpen, 'invisible'],
                                        )}
                                        icon='ellipsis'
                                        popoverTarget={args.popoverId}
                                        style={{ anchorName: args.anchorName }}
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                )}
                                content={(args) => (
                                    <PopoverContainer>
                                        <Button
                                            className='w-full'
                                            variant='ghost'
                                            icon='copy'
                                            onClick={() => {
                                                duplicateOccurrence({
                                                    ref: props.occurrence.ref,
                                                });
                                                args.close();
                                            }}
                                        >
                                            Duplicate
                                        </Button>

                                        <Button
                                            className='w-full'
                                            variant='ghost'
                                            icon='trash'
                                            onClick={() => {
                                                deleteOccurrence({
                                                    ref: props.occurrence.ref,
                                                });
                                                args.close();
                                            }}
                                        >
                                            Delete
                                        </Button>
                                    </PopoverContainer>
                                )}
                                side='bottom'
                                align='end'
                            />
                        </div>
                    )}
                    display={(desc) => <span>{desc}</span>}
                    input={(desc, setDesc) => (
                        <input
                            className='grow outline-0'
                            type='text'
                            value={desc}
                            onChange={(e) => setDesc(e.target.value)}
                            placeholder='Add a note'
                        />
                    )}
                    onCommit={(desc) =>
                        updateOccurrence({
                            ref: props.occurrence.ref,
                            description: desc,
                        })
                    }
                />
            </TableCell>
        </TableRow>
    );
}
