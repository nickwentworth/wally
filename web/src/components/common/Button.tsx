import { Icon, IconType } from './Icon';
import { buildClass } from '../../lib/utils';
import { Link } from 'react-router';

type StyleProps = {
    variant: 'primary' | 'outline' | 'ghost';
    icon?: IconType;
};

type ButtonProps = React.ComponentProps<'button'> & StyleProps;

export function Button(props: ButtonProps) {
    const { variant, icon, children, className, ...rest } = props;

    return (
        <button
            type='button'
            {...rest}
            className={buildButtonClass({ variant, icon, children, className })}
        >
            {icon && <Icon icon={icon} size={16} />}
            {children}
        </button>
    );
}

type LinkButtonProps = React.ComponentProps<'a'> &
    StyleProps & { href: string };

export function LinkButton(props: LinkButtonProps) {
    const { variant, icon, children, className, href, ...rest } = props;

    return (
        <Link
            to={href}
            {...rest}
            className={buildButtonClass({ variant, icon, children, className })}
        >
            {icon && <Icon icon={icon} size={16} />}
            {children}
        </Link>
    );
}

function buildButtonClass(
    p: StyleProps & {
        children?: React.ReactNode;
        className?: string;
    },
) {
    const isChildOnly = !!p.children && !p.icon;
    const isIconOnly = !p.children && !!p.icon;
    const isBoth = !!p.children && !!p.icon;

    return buildClass(
        'text-sm flex items-center gap-1.5 rounded-lg',
        'disabled:pointer-events-none disabled:opacity-50',

        [
            p.variant === 'primary',
            'bg-moss-500 hover:bg-moss-600 text-cream-50',
        ],
        [
            p.variant === 'outline',
            'bg-transparent hover:bg-cream-200/30 border-cream-200 border',
        ],
        [p.variant === 'ghost', 'bg-transparent hover:bg-cream-200/30'],

        [isIconOnly, 'p-2'],
        [isChildOnly, 'px-3 py-2'],
        [isBoth, 'pl-2.5 pr-3 py-2'],

        p.className,
    );
}
