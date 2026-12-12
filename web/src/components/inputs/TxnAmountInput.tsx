import { useState } from 'react';
import { buildClass } from '../../lib/utils';

const MAGNITUDE_RE = /^\d*\.?\d{0,2}$/;

type TxnAmountInputProps = {
    amount: number;
    setAmount: (amt: number) => void;
    size: 'lg' | 'md' | 'sm';
    contained?: boolean;
};

export function TxnAmountInput(props: TxnAmountInputProps) {
    const [magnitude, setMagnitude] = useState(
        props.amount === 0 ? '' : Math.abs(props.amount).toString(),
    );
    const [isExpense, setIsExpense] = useState(props.amount <= 0);

    function updateCaller(mag: string, expense: boolean) {
        const parsed = Number.parseFloat(mag) || 0;
        props.setAmount(expense ? -parsed : parsed);
    }

    const onSignToggle = () => {
        setIsExpense(!isExpense);
        updateCaller(magnitude, !isExpense);
    };

    const onMagnitudeChange = (raw: string) => {
        let value = raw;
        let expense = isExpense;

        if (!MAGNITUDE_RE.test(value)) {
            return;
        }

        setMagnitude(value);
        updateCaller(value, expense);
    };

    return (
        <div
            className={buildClass(
                'bg-white font-mono font-medium flex',

                [props.size === 'lg', 'text-3xl'],
                [props.size === 'lg' && !props.contained, 'h-15'],

                [props.size === 'md', 'text-2xl'],
                [props.size === 'md' && !props.contained, 'h-13'],

                [props.size === 'sm', ''],
                [props.size === 'sm' && !props.contained, 'h-10'],

                [
                    !props.contained,
                    'border-cream-200 border rounded-lg overflow-hidden',
                ],
                [!!props.contained, 'w-full h-full'],
            )}
        >
            <button
                className={buildClass(
                    'bg-cream-100 border-cream-200 border-r shrink-0',
                    [props.size === 'lg', 'w-12'],
                    [props.size === 'md', 'w-10'],
                    [props.size === 'sm', 'w-8'],
                )}
                onClick={onSignToggle}
                type='button'
            >
                {isExpense ? <>&ndash;</> : '+'}
            </button>

            <span className='pl-2 pr-1 content-center'>$</span>

            <input
                className={buildClass(
                    'w-0 min-w-0 grow pr-2 outline-0',
                    [props.size === 'lg', ''],
                    [props.size === 'md', ''],
                    [props.size === 'sm', 'text-right'],
                )}
                type='text'
                placeholder='0.00'
                value={magnitude}
                onChange={(e) => onMagnitudeChange(e.target.value)}
            />
        </div>
    );
}
