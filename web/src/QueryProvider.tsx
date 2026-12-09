import { useState } from 'react';
import { useToast } from './components/common/Toast';
import {
    MutationCache,
    QueryClient,
    QueryClientProvider,
} from '@tanstack/react-query';

export function QueryProvider(props: React.PropsWithChildren) {
    const toast = useToast();

    const [queryClient] = useState(
        () =>
            new QueryClient({
                mutationCache: new MutationCache({
                    onError: (err) => {
                        toast.add({ level: 'error', message: err.message });
                    },
                }),
            }),
    );

    return (
        <QueryClientProvider client={queryClient}>
            {props.children}
        </QueryClientProvider>
    );
}
