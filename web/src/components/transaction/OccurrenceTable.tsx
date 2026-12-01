import { Occurrence } from '../../lib/transactions';
import {
    Loading,
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '../common';

import { OccurrenceRow } from './OccurrenceRow';

type OccurrenceTableProps = {
    // TODO: more distinct types here, like MaybePending<T>, MaybeError<T>, or Loadable<T> for example
    occurrences?: Occurrence[];
};

export function OccurrenceTable(props: OccurrenceTableProps) {
    if (props.occurrences === undefined) {
        return (
            <div className='flex justify-center items-center gap-1'>
                <Loading variant='spin' size='md' />
                Fetching transactions
            </div>
        );
    }

    return (
        <Table variant='spreadsheet' fixed stickyHeader>
            <TableHead>
                <TableRow>
                    <TableHeader className='w-35' text='Date' />
                    <TableHeader className='w-40' text='Category' />
                    <TableHeader className='w-40' text='Amount' align='right' />
                    <TableHeader text='Description' />
                </TableRow>
            </TableHead>

            <TableBody>
                {props.occurrences.map((occ) => (
                    <OccurrenceRow
                        occurrence={occ}
                        // TODO: once occurrence reference is ready, will use that
                        key={`${occ.id}_${occ.date}`}
                    />
                ))}
            </TableBody>
        </Table>
    );
}
