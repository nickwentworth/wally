import { useLocation } from 'react-router';
import { Icon, IconType, LinkButton } from '../common';
import { buildClass } from '../../lib/utils';

type NavBarLinkProps = {
    href: string;
    text: string;
    icon: IconType;
};

export function NavBarLink(props: NavBarLinkProps) {
    const location = useLocation();
    const isActive = props.href === location.pathname;

    return (
        <LinkButton
            href={props.href}
            variant='ghost'
            className={buildClass([
                isActive,
                'bg-white hover:bg-white font-semibold shadow-xs',
            ])}
        >
            <Icon
                icon={props.icon}
                size={18}
                className={isActive ? 'text-moss-500' : ''}
            />
            {props.text}
        </LinkButton>
    );
}
