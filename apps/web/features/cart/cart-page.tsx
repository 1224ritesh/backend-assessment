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
  SHARED_CARTS_QUERY,
} from '../../lib/graphql';
import type { Country, MyCartData, SharedCartsData } from '../../lib/graphql-types';
import { describeCheckoutAbility } from '../../lib/role-guidance';
import { useToast } from '../../lib/toast-context';

type PaymentMethodData = {
  myPaymentMethods: {
    id: string;
    type: string;
    last4: string;
  }[];
};

function canManageCart(
  user: { id: string; role: string; country: string | null },
  cart: { userId: string; country: string | null } | undefined,
): boolean {
  if (!cart) return false;
  if (user.role === 'ADMIN') return true;
  if (cart.userId === user.id) return true;
  if (user.country && cart.country === user.country) return true;
  return false;
}

export function CartPage() {
  const { user, isLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [selectedPayment, setSelectedPayment] = useState('');
  const [placing, setPlacing] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);
  const [expandedCarts, setExpandedCarts] = useState<Set<string>>(new Set());

  const { data, loading } = useQuery(MY_CART_QUERY, { skip: !user });
  const { data: sharedData, loading: sharedLoading } = useQuery(SHARED_CARTS_QUERY, {
    skip: !user,
  });
  const { data: paymentData } = useQuery(MY_PAYMENT_METHODS_QUERY, { skip: !user });

  const [updateCartItem] = useMutation(UPDATE_CART_ITEM_MUTATION, {
    refetchQueries: [{ query: MY_CART_QUERY }, { query: SHARED_CARTS_QUERY }],
  });
  const [clearCart] = useMutation(CLEAR_CART_MUTATION, {
    refetchQueries: [{ query: MY_CART_QUERY }, { query: SHARED_CARTS_QUERY }],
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
  if (!user) return null;

  const cart = (data as MyCartData | undefined)?.myCart;
  const sharedCarts = (sharedData as SharedCartsData | undefined)?.sharedCarts ?? [];
  const payments = (paymentData as PaymentMethodData | undefined)?.myPaymentMethods ?? [];
  const cartCountry = (cart?.country ?? user.country ?? null) as Country | null;
  const canEdit = canManageCart(user, cart);

  const toggleCart = (cartId: string) => {
    setExpandedCarts((prev) => {
      const next = new Set(prev);
      if (next.has(cartId)) next.delete(cartId);
      else next.add(cartId);
      return next;
    });
  };

  const handleUpdateItem = async (cartItemId: string, quantity: number) => {
    setUpdatingItemId(cartItemId);
    try {
      await updateCartItem({
        variables: {
          input: { cartItemId, quantity },
        },
      });
    } catch (err: unknown) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to update cart item',
        variant: 'error',
      });
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleClearCart = async () => {
    setClearing(true);
    try {
      await clearCart();
    } catch (err: unknown) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to clear cart',
        variant: 'error',
      });
    } finally {
      setClearing(false);
    }
  };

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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6 rounded-3xl border border-sky-100/80 bg-white/80 backdrop-blur p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.18em] text-sky-700 font-semibold uppercase">
                Workspace
              </p>
              <h1 className="mt-2 text-3xl font-bold text-slate-900">Cart Dashboard</h1>
              <p className="mt-2 text-sm text-slate-600">{describeCheckoutAbility(user.role)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-right min-w-40">
              <p className="text-xs text-slate-500 uppercase tracking-wide">Role</p>
              <p className="text-base font-semibold text-slate-900">{user.role}</p>
              <p className="text-xs text-slate-500 mt-1">Country: {user.country ?? 'N/A'}</p>
            </div>
          </div>
        </div>

        {loading && (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-5 h-20 animate-pulse" />
            ))}
          </div>
        )}

        {cart && cart.items.length === 0 && (
          <div className="text-center py-16 rounded-3xl border border-slate-200 bg-white/90">
            <p className="text-2xl font-semibold text-slate-800 mb-2">Your cart is empty</p>
            <p className="text-slate-500 mb-4">
              Pick items from restaurants and build your first order.
            </p>
            <Link
              href="/restaurants"
              className="inline-flex items-center gap-2 bg-orange-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-orange-700"
            >
              Browse Restaurants
            </Link>
          </div>
        )}

        {cart && cart.items.length > 0 && (
          <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
            <div className="bg-white/90 rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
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
                        onClick={() => handleUpdateItem(item.id, item.quantity - 1)}
                        disabled={!canEdit || updatingItemId === item.id}
                        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-red-600 rounded-l-xl hover:bg-slate-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        −
                      </button>
                      <span className="w-10 text-center text-sm font-semibold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => handleUpdateItem(item.id, item.quantity + 1)}
                        disabled={!canEdit || updatingItemId === item.id}
                        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-green-600 rounded-r-xl hover:bg-slate-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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

            <div className="bg-white/90 rounded-3xl border border-slate-100 shadow-sm p-6 space-y-5 h-fit">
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
                  onClick={handleClearCart}
                  disabled={!canEdit || clearing}
                  className="px-5 py-3 rounded-xl text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {clearing ? 'Clearing...' : 'Clear'}
                </button>
              </div>
            </div>
          </div>
        )}

        {sharedLoading && (
          <div className="mt-8 space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="rounded-2xl bg-white/90 border border-slate-100 h-20 animate-pulse"
              />
            ))}
          </div>
        )}

        {sharedCarts.length > 0 && (
          <div className="mt-10">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs tracking-[0.16em] text-slate-500 uppercase font-semibold">
                  Collaboration
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">Shared Carts</h2>
              </div>
              <span className="inline-flex items-center rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                {sharedCarts.length} Active
              </span>
            </div>

            <div className="space-y-3">
              {sharedCarts.map((sharedCart) => {
                const isExpanded = expandedCarts.has(sharedCart.id);
                const canManageShared = canManageCart(user, sharedCart);
                const ownerName = sharedCart.userName || 'User';
                const ownerInitial = ownerName.charAt(0).toUpperCase();

                return (
                  <div
                    key={sharedCart.id}
                    className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-all duration-200 ${
                      isExpanded
                        ? 'border-sky-200 shadow-[0_10px_30px_-20px_rgba(2,132,199,0.45)]'
                        : 'border-slate-200'
                    }`}
                  >
                    <button
                      onClick={() => toggleCart(sharedCart.id)}
                      className="w-full px-5 py-4 sm:px-6 sm:py-5 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700 text-sm font-bold">
                            {ownerInitial}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {ownerName}&apos;s Cart
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                {sharedCart.items.length} items
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                {sharedCart.country ?? 'N/A'}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-medium ${
                                  canManageShared
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {canManageShared ? 'Can Edit' : 'View Only'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-base font-bold text-orange-600">
                            {formatCurrency(sharedCart.total, sharedCart.country)}
                          </span>
                          <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180 bg-slate-100' : 'bg-white'
                            }`}
                            aria-hidden="true"
                          >
                            <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current">
                              <path d="M5.2 7.2a.75.75 0 0 1 1.06 0L10 10.94l3.74-3.74a.75.75 0 1 1 1.06 1.06l-4.27 4.27a.75.75 0 0 1-1.06 0L5.2 8.26a.75.75 0 0 1 0-1.06Z" />
                            </svg>
                          </span>
                        </div>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-slate-100 bg-slate-50/70 p-3 sm:p-4">
                        <div className="space-y-2.5">
                          {sharedCart.items.map((item) => (
                            <div
                              key={item.id}
                              className="rounded-xl border border-slate-200 bg-white px-4 py-3 sm:px-5 sm:py-4 flex items-center justify-between gap-3"
                            >
                              <div>
                                <p className="font-semibold text-slate-900">{item.menuItemName}</p>
                                <p className="text-sm text-slate-500 mt-0.5">
                                  {formatCurrency(item.menuItemPrice, sharedCart.country)} each
                                </p>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="flex items-center bg-slate-100 rounded-xl">
                                  <button
                                    onClick={() => handleUpdateItem(item.id, item.quantity - 1)}
                                    disabled={!canManageShared || updatingItemId === item.id}
                                    className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-red-600 rounded-l-xl hover:bg-slate-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    −
                                  </button>
                                  <span className="w-10 text-center text-sm font-semibold text-slate-900">
                                    {item.quantity}
                                  </span>
                                  <button
                                    onClick={() => handleUpdateItem(item.id, item.quantity + 1)}
                                    disabled={!canManageShared || updatingItemId === item.id}
                                    className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-green-600 rounded-r-xl hover:bg-slate-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    +
                                  </button>
                                </div>
                                <span className="text-sm font-semibold text-slate-900 w-20 text-right">
                                  {formatCurrency(
                                    item.menuItemPrice * item.quantity,
                                    sharedCart.country,
                                  )}
                                </span>
                              </div>
                            </div>
                          ))}

                          {!canManageShared && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
                              View only: this shared cart can be inspected but not updated.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
