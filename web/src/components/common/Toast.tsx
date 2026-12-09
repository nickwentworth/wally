import { createContext, useContext, useMemo, useState } from 'react';
import { buildClass } from '../../lib/utils';
import { Button } from './Button';
import { Icon } from './Icon';

let TOAST_ID_COUNTER = 0;

type Toast = {
    level: 'error' | 'warning' | 'info';
    message: string;
};

type ToastControls = {
    add: (toast: Toast) => void;
};

const ToastContext = createContext<ToastControls>({
    add: (toast) =>
        console.warn(
            `Parent ToastProvider not found, unable to display ${toast.level}: ${toast.message}`,
        ),
});

export const useToast = () => useContext(ToastContext);

export function ToastProvider(props: React.PropsWithChildren) {
    const [toasts, setToasts] = useState(new Map<number, Toast>());

    function dismiss(id: number) {
        setToasts((curr) => {
            // In case of extra dismiss calls, prevent extra re-render
            if (!curr.has(id)) {
                return curr;
            }

            const next = new Map(curr);
            next.delete(id);
            return next;
        });
    }

    const controls = useMemo<ToastControls>(
        () => ({
            add: (toast) => {
                const id = TOAST_ID_COUNTER++;

                setToasts((curr) => {
                    const next = new Map(curr);
                    next.set(id, toast);
                    return next;
                });

                setTimeout(() => dismiss(id), 5_000);
            },
        }),
        [],
    );

    return (
        <>
            <ToastContext value={controls}>{props.children}</ToastContext>

            <div
                className={buildClass(
                    'fixed right-0 bottom-0',
                    'flex flex-col items-end justify-end gap-2 p-2',
                    'pointer-events-none',
                )}
            >
                {Array.from(toasts.entries()).map(([id, toast]) => (
                    <div
                        key={id}
                        className={buildClass(
                            'min-w-60 max-w-100 flex items-center gap-2 p-2',
                            'rounded-lg shadow pointer-events-auto',
                            [
                                toast.level === 'error',
                                'bg-red-300 text-red-900',
                            ],
                            [
                                toast.level === 'warning',
                                'bg-amber-200 text-amber-900',
                            ],
                            [
                                toast.level === 'info',
                                'bg-blue-200 text-blue-900',
                            ],
                        )}
                    >
                        <div className='shrink-0 pl-2 pr-1'>
                            {toast.level === 'error' && (
                                <Icon icon='error' size={16} />
                            )}
                            {toast.level === 'warning' && (
                                <Icon icon='warning' size={16} />
                            )}
                            {toast.level === 'info' && (
                                <Icon icon='info' size={16} />
                            )}
                        </div>

                        <div className='mr-auto'>{toast.message}</div>

                        <Button
                            variant='ghost'
                            icon='close'
                            onClick={() => dismiss(id)}
                        />
                    </div>
                ))}
            </div>
        </>
    );
}
