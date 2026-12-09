import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { ProtectedLayout } from './ProtectedLayout';
import { Transactions } from './routes/Transactions';
import { Categories } from './routes/Categories';
import { PublicLayout } from './PublicLayout';
import { Login } from './routes/Login';
import { ToastProvider } from './components/common/Toast';
import { QueryProvider } from './QueryProvider';

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <ToastProvider>
            <QueryProvider>
                <BrowserRouter>
                    <Routes>
                        {/* Protected routes, requiring an authenticated user */}
                        <Route element={<ProtectedLayout />}>
                            <Route
                                index
                                element={<Navigate to='/transactions' />}
                            />
                            <Route
                                path='/transactions'
                                element={<Transactions />}
                            />
                            <Route
                                path='/categories'
                                element={<Categories />}
                            />
                        </Route>

                        {/* Public routes open to any visitors */}
                        <Route element={<PublicLayout />}>
                            <Route path='/login' element={<Login />} />
                        </Route>
                    </Routes>
                </BrowserRouter>
            </QueryProvider>
        </ToastProvider>
    </React.StrictMode>,
);
