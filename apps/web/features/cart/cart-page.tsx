'use client';

import { useQuery, useMutation } from '@apollo/client/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useAuth } from '../../core/auth/auth-context';
import { Navbar } from '../../shared/ui/navbar';
import { formatCurrency } from '../../lib/currency';
import {
  CLEAR_CART_MUTATION,
  MY_CART_QUERY,
  MY_PAYMENT_METHODS_QUERY,
  ORDERS_QUERY,
  PLACE_ORDER_MUTATION,
  UPDATE_CART_ITEM_MUTATION,
} from '../../lib/graphql';
import type { Country, MyCartData } from '../../lib/graphql-types';
import { describeCheckoutAbility } from '../../lib/role-guidance';
import { useToast } from '../../lib/toast-context';

type PaymentMethodData = {
  myPaymentMethods: {
    id: string;
    type: string;
    last4: string;
  }[];
};

export function CartPage() {
  const { user, isLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [selectedPayment, setSelectedPayment] = useState('');
  const [placing, setPlacing] = useState(false);

  const { data, loading } = useQuery(MY_CART_QUERY, { skip: !user });
  const { data: paymentData } = useQuery(MY_PAYMENT_METHODS_QUERY, { skip: !user });

  const [updateCartItem] = useMutation(UPDATE_CART_ITEM_MUTATION, {
    refetchQueries: [{ query: MY_CART_QUERY }],
  });
  const [clearCart] = useMutation(CLEAR_CART_MUTATION, {
    refetchQueries: [{ query: MY_CART_QUERY }],
  });
  const [placeOrder] = useMutation(PLACE_ORDER_MUTATION, {
    refetchQueries: [{ query: MY_CART_QUERY }, { query: ORDERS_QUERY }],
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

  const cart = (data as MyCartData | undefined)?.myCart;
  const payments = (paymentData as PaymentMethodData | undefined)?.myPaymentMethods ?? [];
  const cartCountry = (cart?.country ?? user.country ?? null) as Country | null;

  const handlePlaceOrder = async () => {
    if (!selectedPayment) return;
    setPlacing(true);
    try {
      await placeOrder({ variables: { input: { paymentMethodId: selectedPayment } } });
      router.push('/orders');
    } catch (err: unknown) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to place order',
        variant: 'error',
      });
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">My Cart</h1>
        <div className="mb-6 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <p className="font-medium">What you can do</p>
          <p className="mt-1 text-sky-800">{describeCheckoutAbility(user.role)}</p>
        </div>

        {loading && (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-5 h-20 animate-pulse" />
            ))}
          </div>
        )}

        {cart && cart.items.length === 0 && (
          <div className="text-center py-16">
            <span className="text-5xl block mb-4">🛒</span>
            <p className="text-slate-500 mb-4">Your cart is empty</p>
            <Link
              href="/restaurants"
              className="inline-flex items-center gap-2 bg-orange-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-orange-700"
            >
              Browse Restaurants
            </Link>
          </div>
        )}

        {cart && cart.items.length > 0 && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              {cart.items.map((item, idx: number) => (
                <div
                  key={item.id}
                  className={`p-5 flex items-center justify-between ${
                    idx > 0 ? 'border-t border-slate-100' : ''
                  }`}
                >
                  <div>
                    <p className="font-semibold text-slate-900">{item.menuItemName}</p>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {formatCurrency(item.menuItemPrice, cartCountry)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-slate-100 rounded-xl">
                      <button
                        onClick={() =>
                          updateCartItem({
                            variables: {
                              input: { cartItemId: item.id, quantity: item.quantity - 1 },
                            },
                          })
                        }
                        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-red-600 rounded-l-xl hover:bg-slate-200 font-medium"
                      >
                        −
                      </button>
                      <span className="w-10 text-center text-sm font-semibold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateCartItem({
                            variables: {
                              input: { cartItemId: item.id, quantity: item.quantity + 1 },
                            },
                          })
                        }
                        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-green-600 rounded-r-xl hover:bg-slate-200 font-medium"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-slate-900 w-20 text-right">
                      {formatCurrency(item.menuItemPrice * item.quantity, cartCountry)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold text-slate-900">Total</span>
                <span className="text-2xl font-bold text-orange-600">
                  {formatCurrency(cart.total, cartCountry)}
                </span>
              </div>

              {user.role !== 'MEMBER' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Payment Method
                  </label>
                  {payments.length === 0 ? (
                    user.role === 'ADMIN' ? (
                      <p className="text-sm text-slate-500">
                        No payment methods.{' '}
                        <Link href="/payments" className="text-orange-600 hover:underline">
                          Add one
                        </Link>
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No payment method is assigned to you yet. Ask the admin to add one.
                      </p>
                    )
                  ) : (
                    <select
                      value={selectedPayment}
                      onChange={(e) => setSelectedPayment(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50
                      focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-900"
                    >
                      <option value="">Select a payment method</option>
                      {payments.map((pm) => (
                        <option key={pm.id} value={pm.id}>
                          {pm.type.replace('_', ' ')} •••• {pm.last4}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                {user.role !== 'MEMBER' ? (
                  <button
                    onClick={handlePlaceOrder}
                    disabled={!selectedPayment || placing}
                    className="flex-1 bg-green-600 text-white py-3 rounded-xl font-medium
                      hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                  >
                    {placing ? 'Placing...' : 'Place Order'}
                  </button>
                ) : (
                  <div className="flex-1 bg-slate-100 text-slate-500 py-3 rounded-xl font-medium text-center text-sm">
                    Only Managers and Admins can place orders
                  </div>
                )}
                <button
                  onClick={() => clearCart()}
                  className="px-5 py-3 rounded-xl text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-100"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
