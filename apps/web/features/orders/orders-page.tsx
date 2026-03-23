'use client';

import { useQuery, useMutation } from '@apollo/client/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useAuth } from '../../core/auth/auth-context';
import { Navbar } from '../../shared/ui/navbar';
import { formatCurrency } from '../../lib/currency';
import { CANCEL_ORDER_MUTATION, ORDERS_QUERY } from '../../lib/graphql';
import { describeOrdersAbility } from '../../lib/role-guidance';

type OrderView = {
  id: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    country: 'INDIA' | 'AMERICA' | null;
  };
  status: string;
  totalAmount: number;
  country: 'INDIA' | 'AMERICA';
  createdAt: string;
  items: {
    id: string;
    menuItemName: string;
    quantity: number;
    price: number;
  }[];
};

type OrdersData = {
  orders: OrderView[];
};

const STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  DRAFT: { bg: 'bg-slate-50', text: 'text-slate-600', dot: 'bg-slate-400' },
  PLACED: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500' },
  CANCELLED: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
  COMPLETED: { bg: 'bg-green-50', text: 'text-green-700', dot: 'bg-green-500' },
};

export function OrdersPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const { data, loading } = useQuery(ORDERS_QUERY, { skip: !user });
  const [cancelOrder] = useMutation(CANCEL_ORDER_MUTATION, {
    refetchQueries: [{ query: ORDERS_QUERY }],
  });

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, router, user]);

  if (isLoading) return <div className="p-8">Loading...</div>;
  if (!user) {
    return null;
  }

  const orders = (data as OrdersData | undefined)?.orders ?? [];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">Orders</h1>
        <div className="mb-6 rounded-2xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm text-violet-900">
          <p className="font-medium">Order access</p>
          <p className="mt-1 text-violet-800">{describeOrdersAbility(user.role)}</p>
        </div>

        {loading && (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 h-36 animate-pulse" />
            ))}
          </div>
        )}

        {orders.length === 0 && !loading && (
          <div className="text-center py-16">
            <span className="text-5xl block mb-4">📦</span>
            <p className="text-slate-500">No orders yet</p>
          </div>
        )}

        <div className="space-y-4">
          {orders.map((order) => {
            const style = STATUS_STYLES[order.status] ?? STATUS_STYLES.DRAFT;
            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
              >
                <div className="p-5 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900">
                        Order #{order.id.slice(-8).toUpperCase()}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${style.bg} ${style.text}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      <span className="font-medium text-slate-500">
                        Placed by {order.user.name}
                      </span>
                      <span className="ml-1">· {order.user.email}</span>
                      <span className="ml-1">· {order.user.role}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(order.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {order.country && (
                        <span className="ml-2">
                          · {order.country === 'INDIA' ? '🇮🇳' : '🇺🇸'} {order.country}
                        </span>
                      )}
                    </p>
                  </div>
                  {order.status === 'PLACED' && user.role !== 'MEMBER' && (
                    <button
                      onClick={() => cancelOrder({ variables: { orderId: order.id } })}
                      className="text-sm text-red-600 hover:text-red-800 px-3 py-1.5 rounded-lg
                        bg-red-50 hover:bg-red-100 font-medium"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div className="border-t border-slate-100 px-5">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex justify-between text-sm border-b border-slate-50 last:border-0"
                    >
                      <span className="text-slate-700">
                        {item.menuItemName} <span className="text-slate-400">×{item.quantity}</span>
                      </span>
                      <span className="font-medium text-slate-900">
                        {formatCurrency(item.price * item.quantity, order.country)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="px-5 py-4 bg-slate-50 flex justify-between items-center">
                  <span className="text-sm font-medium text-slate-600">Total</span>
                  <span className="text-lg font-bold text-slate-900">
                    {formatCurrency(order.totalAmount, order.country)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
