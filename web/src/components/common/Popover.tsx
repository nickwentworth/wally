import React, { useId, useRef, useState } from 'react';
import { buildClass } from '../../lib/utils';

export type TriggerArgs = {
    isOpen: boolean;
    popoverId: string;
    anchorName: string;
    open: () => void;
    close: () => void;
};

type ContentArgs = {
    close: () => void;
};

type PopoverProps = {
    trigger: (a: TriggerArgs) => React.ReactNode;
    content: (a: ContentArgs) => React.ReactNode;
    onOpen?: () => void;
    onClose?: () => void;
    side: 'bottom' | 'top';
    align: 'start' | 'center' | 'end' | 'stretch';
    gap?: 'sm' | 'md' | 'lg';
};

export function Popover(props: PopoverProps) {
    const popoverId = useId();
    const popoverRef = useRef<HTMLDivElement>(null);
    const [isOpen, setIsOpen] = useState(false);

    const anchor = `--${popoverId}`;

    const open = () => popoverRef.current?.showPopover();
    const close = () => popoverRef.current?.hidePopover();

    return (
        <>
            {props.trigger({
                isOpen,
                popoverId,
                anchorName: anchor,
                open,
                close,
            })}

            <div
                id={popoverId}
                ref={popoverRef}
                popover='auto'
                onToggle={(e) => {
                    const open = e.newState === 'open';
                    setIsOpen(open);
                    if (open) {
                        props.onOpen?.();
                    } else {
                        props.onClose?.();
                    }
                }}
                onClick={(e) => {
                    // Content floats separate from its DOM parent,
                    // so keep clicks from bubbling out
                    e.stopPropagation();
                }}
                style={{ positionAnchor: anchor }}
                className={buildClass(
                    'text-inherit bg-transparent overflow-visible',
                    '[position-try-fallbacks:flip-block]',

                    [!props.gap, '[--offset:0px]'],
                    [props.gap === 'sm', '[--offset:--spacing(1)]'],
                    [props.gap === 'md', '[--offset:--spacing(2)]'],
                    [props.gap === 'lg', '[--offset:--spacing(4)]'],

                    [
                        props.side === 'bottom',
                        '[position-area:bottom_center] mt-(--offset)',
                    ],
                    [
                        props.side === 'top',
                        '[position-area:top_center] mb-(--offset)',
                    ],

                    [props.align === 'start', 'justify-self-start'],
                    [props.align === 'end', 'justify-self-end'],
                    [props.align === 'center', ''],
                    [props.align === 'stretch', 'justify-self-stretch w-full'],
                )}
            >
                {props.content({ close })}
            </div>
        </>
    );
}
