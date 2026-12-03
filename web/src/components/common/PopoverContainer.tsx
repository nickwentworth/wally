import { buildClass } from '../../lib/utils';

type PopoverContainerProps = React.PropsWithChildren<{
    className?: string;
}>;

export function PopoverContainer(props: PopoverContainerProps) {
    return (
        <div
            className={buildClass(
                'bg-white border-cream-200 hover:border-cream-400 border',
                'flex flex-col p-1 rounded-lg shadow-lg overflow-auto',
                props.className,
            )}
        >
            {props.children}
        </div>
    );
}
