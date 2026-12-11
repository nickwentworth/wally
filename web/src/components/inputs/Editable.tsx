import { useRef } from 'react';
import { useEffect } from 'react';
import { useState } from 'react';
import { buildClass } from '../../lib/utils';

type EditableProps<T> = {
    value: T;
    onCommit: (value: T) => void;
    wrap?: (outlet: React.ReactNode) => React.ReactNode;
    display: (value: T) => React.ReactNode;
    input: (
        value: T,
        setDraft: (value: T) => void,
        commit: (value: T) => void,
    ) => React.ReactNode;
};

/**
 * Represents a single component that has a different state while it is being edited.
 *
 * After the user exits the input naturally, either by clicking out or tabbing through,
 * or pressing "Enter", the changes are committed (via `onCommit`).
 *
 * If the user instead presses "Escape", the changes are scrapped and editing stops.
 */
export function Editable<T>(props: EditableProps<T>) {
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState(props.value);

    const editRef = useRef<HTMLDivElement>(null);

    const displayRef = useRef<HTMLButtonElement>(null);
    const doDisplayRefocus = useRef(false);

    const wrap = props.wrap ? props.wrap : (outlet: React.ReactNode) => outlet;

    function finishEditng(value: T | undefined, refocus: boolean) {
        if (value !== undefined && value !== props.value) {
            props.onCommit(value);
        }

        doDisplayRefocus.current = refocus;
        setDraft(props.value);
        setIsEditing(false);
    }

    // Callbacks after isEditing state propagates, to access elements properly
    useEffect(() => {
        if (isEditing) {
            // Reset draft when we start editing again
            setDraft(props.value);

            // And try to focus the first focus-able element
            const el =
                editRef.current?.querySelector<HTMLElement>(
                    'input,select,textarea',
                ) ?? editRef.current?.querySelector<HTMLElement>('button');

            el?.focus();
            // Also select inputs for easier editing
            if (el instanceof HTMLInputElement) {
                el.select();
            }
        } else if (doDisplayRefocus.current) {
            displayRef.current?.focus();
        }
    }, [isEditing]);

    if (isEditing) {
        return (
            <div
                className='w-full h-full border-2 border-moss-500'
                ref={editRef}
                onBlur={(e) => {
                    // When moving out of this element
                    if (!e.currentTarget.contains(e.relatedTarget)) {
                        finishEditng(draft, false);
                    }
                }}
                onKeyDown={(e) => {
                    if (e.key.toUpperCase() === 'ESCAPE') {
                        e.preventDefault();
                        finishEditng(undefined, true);
                    } else if (e.key.toUpperCase() === 'ENTER') {
                        e.preventDefault();
                        finishEditng(draft, true);
                    }
                }}
            >
                {wrap(
                    props.input(draft, setDraft, (value) =>
                        finishEditng(value, true),
                    ),
                )}
            </div>
        );
    } else {
        return (
            <button
                className={buildClass(
                    'w-full h-full text-left rounded-[1px]',
                    'border-2 border-transparent focus:border-moss-500',
                    'outline-0',
                )}
                ref={displayRef}
                onClick={() => setIsEditing(true)}
            >
                {wrap(props.display(props.value))}
            </button>
        );
    }
}
