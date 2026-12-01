import { createContext, useCallback, useContext, useRef } from 'react';
import { buildClass } from '../../lib/utils';

type StickyContext = {
    register: (el: HTMLElement | null) => (() => void) | undefined;
};
const StickyContext = createContext<StickyContext | null>(null);

type ScrollAreaProps = React.PropsWithChildren<{
    className?: string;
}>;

export function ScrollArea(props: ScrollAreaProps) {
    const refs = useRef(new Set<HTMLElement>());

    const register = useCallback((el: HTMLElement | null) => {
        if (!el) {
            return;
        }

        function update() {
            const nodes = Array.from(refs.current.values());
            nodes.sort((a, b) =>
                a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
                    ? -1
                    : 1,
            );

            nodes.forEach((node, idx) => {
                // Earlier sticky nodes whose box holds this will stay pinned above
                // Anything else will have scrolled past by the time this node sticks
                const above = nodes
                    .slice(0, idx)
                    .filter((other) => other.parentElement?.contains(node));

                const height = above.reduce(
                    (sum, curr) => sum + curr.offsetHeight,
                    0,
                );

                node.style.position = 'sticky';
                node.style.top = `${height}px`;

                // Same comparison as above, just checking nodes coming afterwards
                const isStacked = nodes
                    .slice(idx + 1)
                    .some((other) => node.parentElement?.contains(other));

                // TODO: add a better defined approach for this, maybe in hook/context?
                node.toggleAttribute('data-stacked', isStacked);
            });
        }

        refs.current.add(el);
        update();

        return () => {
            refs.current.delete(el);
            update();
        };
    }, []);

    return (
        <StickyContext value={{ register }}>
            <div className={buildClass('overflow-auto', props.className)}>
                {props.children}
            </div>
        </StickyContext>
    );
}

export function Sticky(props: React.ComponentProps<'div'>) {
    const sticky = useStickyRef();

    return (
        <div ref={sticky.register} {...props}>
            {props.children}
        </div>
    );
}

export function useStickyRef() {
    const ctx = useContext(StickyContext);
    if (!ctx) {
        throw new Error('useStickyRef must be called by a child of ScrollArea');
    }
    return ctx;
}
