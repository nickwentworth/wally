import { Button, Icon, Popover } from '../common';
import { NavBarLink } from './NavBarLink';
import { useAuthedUser } from '../../ProtectedLayout';
import { useUserLogout } from '../../lib/user';
import { PopoverContainer } from '../common/PopoverContainer';

export function NavBar() {
    const user = useAuthedUser();
    const userLogout = useUserLogout();

    return (
        <nav className='bg-cream-100 border-cream-200 border-r w-55 flex flex-col gap-3 p-3'>
            <div className='flex gap-2 p-2 items-center'>
                <div className='text-white bg-moss-500 p-1.5 rounded-lg'>
                    <Icon icon='utensils' size={16} />
                </div>
                <strong className='font-bold'>Wally</strong>

                <Icon className='ml-auto' icon='close' size={16} />
            </div>

            <div className='mb-auto flex flex-col gap-px'>
                <NavBarLink
                    href='/transactions'
                    text='Transactions'
                    icon='receipt'
                />

                <NavBarLink href='/categories' text='Categories' icon='tag' />
            </div>

            <hr />

            <Popover
                trigger={(args) => (
                    <Button
                        variant='ghost'
                        className='text-left'
                        popoverTarget={args.popoverId}
                        style={{ anchorName: args.anchorName }}
                    >
                        <strong className='bg-moss-400/50 rounded-full w-8 h-8 flex items-center justify-center shrink-0'>
                            {user.first.charAt(0)}
                        </strong>

                        <span className='flex flex-col grow min-w-0'>
                            <strong className='text-xs'>{user.first}</strong>
                            <span className='text-[11px] text-taupe-400 overflow-hidden text-ellipsis'>
                                {user.email}
                            </span>
                        </span>

                        <Icon
                            icon='ellipsis'
                            className='text-taupe-400 shrink-0 rotate-90'
                            size={16}
                        />
                    </Button>
                )}
                content={() => (
                    <PopoverContainer>
                        <Button
                            className='w-full'
                            variant='ghost'
                            icon='logout'
                            onClick={() => userLogout.mutate()}
                        >
                            Logout
                        </Button>
                    </PopoverContainer>
                )}
                side='top'
                align='stretch'
                gap='md'
            />
        </nav>
    );
}
