'use client';

import { useQuery, useMutation } from '@apollo/client/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useAuth } from '../../core/auth/auth-context';
import { Navbar } from '../../shared/ui/navbar';
import {
  ALL_PAYMENT_METHODS_QUERY,
  ALL_USERS_QUERY,
  CREATE_PAYMENT_METHOD_MUTATION,
  DELETE_PAYMENT_METHOD_MUTATION,
} from '../../lib/graphql';
import { useToast } from '../../lib/toast-context';

const PAYMENT_TYPES = [
  { value: 'CREDIT_CARD', label: 'Credit Card', icon: '💳' },
  { value: 'DEBIT_CARD', label: 'Debit Card', icon: '💳' },
  { value: 'UPI', label: 'UPI', icon: '📱' },
  { value: 'WALLET', label: 'Wallet', icon: '👛' },
];

const PAYMENT_TYPES_BY_COUNTRY: Record<'INDIA' | 'AMERICA', typeof PAYMENT_TYPES> = {
  INDIA: PAYMENT_TYPES,
  AMERICA: PAYMENT_TYPES.filter((type) => type.value !== 'UPI'),
};

type PaymentUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  country: string | null;
};

type PaymentMethodView = {
  id: string;
  userId: string;
  type: string;
  last4: string;
};

type AllUsersQueryData = {
  allUsers: PaymentUser[];
};

type AllPaymentMethodsQueryData = {
  allPaymentMethods: PaymentMethodView[];
};

export function PaymentsPage() {
  const { user, isLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [type, setType] = useState('CREDIT_CARD');
  const [last4, setLast4] = useState('');
  const [creating, setCreating] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  const { data, loading } = useQuery(ALL_PAYMENT_METHODS_QUERY, {
    skip: !user || !isAdmin,
  });
  const { data: usersData } = useQuery(ALL_USERS_QUERY, {
    skip: !user || !isAdmin,
  });
  const [createPaymentMethod] = useMutation(CREATE_PAYMENT_METHOD_MUTATION, {
    refetchQueries: [{ query: ALL_PAYMENT_METHODS_QUERY }],
  });
  const [deletePaymentMethod] = useMutation(DELETE_PAYMENT_METHOD_MUTATION, {
    refetchQueries: [{ query: ALL_PAYMENT_METHODS_QUERY }],
  });

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, router, user]);

  const allUsers = (usersData as AllUsersQueryData | undefined)?.allUsers ?? [];
  const methods = (data as AllPaymentMethodsQueryData | undefined)?.allPaymentMethods ?? [];
  const selectedUser = allUsers.find((candidate) => candidate.id === selectedUserId);
  const availablePaymentTypes = selectedUser?.country
    ? PAYMENT_TYPES_BY_COUNTRY[selectedUser.country as 'INDIA' | 'AMERICA']
    : PAYMENT_TYPES;

  useEffect(() => {
    if (!availablePaymentTypes.some((paymentType) => paymentType.value === type)) {
      setType(availablePaymentTypes[0]?.value ?? 'CREDIT_CARD');
    }
  }, [availablePaymentTypes, type]);

  if (isLoading) return <div className="p-8">Loading...</div>;
  if (!user) {
    return null;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
          <span className="text-5xl block mb-4">🔒</span>
          <p className="text-slate-500 font-medium">Admin access required</p>
        </div>
      </div>
    );
  }

  const userMap = new Map<string, PaymentUser>();
  for (const currentUser of allUsers) {
    userMap.set(currentUser.id, currentUser);
  }

  const methodsByUser = methods.reduce(
    (acc: Record<string, PaymentMethodView[]>, paymentMethod: PaymentMethodView) => {
      if (!acc[paymentMethod.userId]) acc[paymentMethod.userId] = [];
      acc[paymentMethod.userId].push(paymentMethod);
      return acc;
    },
    {} as Record<string, PaymentMethodView[]>,
  );

  const handleCreate = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setCreating(true);
    try {
      await createPaymentMethod({
        variables: { input: { userId: selectedUserId, type, last4 } },
      });
      setLast4('');
    } catch (err: unknown) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to create payment method',
        variant: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  const typeInfo = (value: string) =>
    PAYMENT_TYPES.find((paymentType) => paymentType.value === value);
  const countryFlag = (country: string | null) =>
    country === 'INDIA' ? '🇮🇳' : country === 'AMERICA' ? '🇺🇸' : '🌐';

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">Payment Methods</h1>
        <div className="mb-6 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-medium">Admin-only control</p>
          <p className="mt-1 text-amber-800">
            Only the admin can assign and remove payment methods. Managers use the methods assigned
            to them, and Members cannot checkout.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-8"
        >
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Add New Payment Method</h2>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2.3fr)_minmax(220px,1fr)_140px_auto] xl:items-end">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">User</label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-900"
                required
              >
                <option value="">Select a user</option>
                {allUsers.map((currentUser) => (
                  <option key={currentUser.id} value={currentUser.id}>
                    {currentUser.name} ({currentUser.role}){' '}
                    {currentUser.country ? `· ${currentUser.country}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-900"
              >
                {availablePaymentTypes.map((paymentType) => (
                  <option key={paymentType.value} value={paymentType.value}>
                    {paymentType.icon} {paymentType.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Last 4</label>
              <input
                value={last4}
                onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                maxLength={4}
                placeholder="1234"
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-900 font-mono"
                required
              />
            </div>
            <div className="xl:self-end">
              <button
                type="submit"
                disabled={creating || !selectedUserId}
                className="w-full bg-orange-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-orange-700 disabled:opacity-50 shadow-sm xl:w-auto"
              >
                {creating ? '...' : 'Add'}
              </button>
            </div>

            {selectedUser?.country === 'AMERICA' && (
              <div className="text-xs text-slate-500 xl:col-start-2 xl:col-span-2">
                UPI is not available for America users.
              </div>
            )}
          </div>
        </form>

        {loading && (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-5 h-16 animate-pulse" />
            ))}
          </div>
        )}

        {methods.length === 0 && !loading && (
          <div className="text-center py-12">
            <span className="text-4xl block mb-3">💳</span>
            <p className="text-slate-500 text-sm">No payment methods yet</p>
          </div>
        )}

        {Object.entries(methodsByUser).map(([userId, paymentMethods]) => {
          const currentUser = userMap.get(userId);
          return (
            <div
              key={userId}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-4"
            >
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
                <span>{countryFlag(currentUser?.country ?? null)}</span>
                <span className="font-semibold text-slate-900 text-sm">
                  {currentUser?.name ?? 'Unknown User'}
                </span>
                <span className="text-xs text-slate-400">
                  {currentUser?.email} · {currentUser?.role}
                </span>
              </div>
              {paymentMethods.map((paymentMethod, idx: number) => {
                const info = typeInfo(paymentMethod.type);
                return (
                  <div
                    key={paymentMethod.id}
                    className={`p-5 flex items-center justify-between ${idx > 0 ? 'border-t border-slate-100' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{info?.icon ?? '💳'}</span>
                      <p className="font-medium text-slate-900 text-sm">
                        {info?.label ?? paymentMethod.type}{' '}
                        <span className="font-mono text-slate-500">•••• {paymentMethod.last4}</span>
                      </p>
                    </div>
                    <button
                      onClick={() => deletePaymentMethod({ variables: { id: paymentMethod.id } })}
                      className="text-sm text-red-500 hover:text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
