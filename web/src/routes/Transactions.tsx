import { useState } from 'react';
import { Tab, Tabs } from '../components/common/Tabs';
import { OccurrenceGrid } from '../components/transaction/OccurrenceGrid';
import { RecurringTransactionGrid } from '../components/transaction/RecurringTransactionGrid';
import { ScrollArea, Sticky } from '../components/common/ScrollArea';

const TXN_TABS = {
    transactions: { label: 'Transactions', icon: 'list' },
    recurring: { label: 'Recurring', icon: 'repeat' },
} satisfies Record<string, Tab>;

type TxnTab = keyof typeof TXN_TABS;

export function Transactions() {
    const [tab, setTab] = useState<TxnTab>('transactions');

    const tabs = {
        transactions: <OccurrenceGrid />,
        recurring: <RecurringTransactionGrid />,
    } satisfies Record<TxnTab, React.ReactElement>;

    return (
        <div className='h-full bg-cream-50 flex flex-col grow'>
            <h1 className='h-20 border-cream-200 border-b flex items-center px-8 shrink-0'>
                Transactions
            </h1>

            <ScrollArea className='px-8 pb-8'>
                <Sticky className='bg-cream-50 pt-4'>
                    <Tabs
                        tabs={TXN_TABS}
                        active={tab}
                        onChange={setTab}
                        variant='underline'
                    />
                </Sticky>

                <Sticky className='h-4 data-stacked:bg-cream-50' />

                {tabs[tab]}
            </ScrollArea>
        </div>
    );
}
