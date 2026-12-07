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
import { Input } from '../inputs/Input';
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
                    display={(d) => <p className='px-3'>{d}</p>}
                    input={(d, setD) => (
                        <Input
                            className='w-full'
                            type='date'
                            value={d}
                            onChange={(e) => setD(e.target.value)}
                        />
                    )}
                    onCommit={(d) =>
                        updateOccurrence({
                            ref: props.occurrence.ref,
                            date: d,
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
                    input={(catId, setCatId) => (
                        <CategorySelect
                            selectedId={catId ?? undefined}
                            onSelect={(category) => {
                                setCatId(category.id);
                                (document.activeElement as HTMLElement)?.blur();
                            }}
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
                        <p className='px-3'>{formatDollar(amt)}</p>
                    )}
                    input={(amt, setAmt) => (
                        <TxnAmountInput
                            amount={amt}
                            setAmount={setAmt}
                            size='sm'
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
                <div className='flex items-center'>
                    {props.occurrence.recurringTransactionId && (
                        <span
                            className={buildClass(
                                'h-6 bg-cream-100 border border-cream-200',
                                'ml-3 px-1.5 inline-flex items-center gap-1 rounded-full',
                            )}
                        >
                            <Icon icon='repeat' size={12} />
                        </span>
                    )}

                    <Editable
                        value={props.occurrence.description}
                        display={(desc) => (
                            <p className='px-3 grow self-stretch content-center'>
                                {desc}
                            </p>
                        )}
                        input={(desc, setDesc) => (
                            <Input
                                className='grow'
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

                    <Popover
                        trigger={(args) => (
                            <Button
                                variant='outline'
                                className={buildClass(
                                    'mr-1 group-hover:visible',
                                    [!args.isOpen, 'invisible'],
                                )}
                                icon='ellipsis'
                                popoverTarget={args.popoverId}
                                style={{ anchorName: args.anchorName }}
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
            </TableCell>
        </TableRow>
    );
}
