'use client';

import { useQuery, useMutation } from '@apollo/client/react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useAuth } from '../../core/auth/auth-context';
import { Navbar } from '../../shared/ui/navbar';
import { formatCurrency } from '../../lib/currency';
import {
  ADD_TO_CART_MUTATION,
  MENU_ITEMS_QUERY,
  MY_CART_QUERY,
  RESTAURANTS_QUERY,
} from '../../lib/graphql';
import type { Country, MyCartData } from '../../lib/graphql-types';
import { describeUserScope } from '../../lib/role-guidance';
import { useToast } from '../../lib/toast-context';

type RestaurantView = {
  id: string;
  name: string;
  country: Country;
};

type MenuItemView = {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  restaurantId: string;
};

type RestaurantsQueryData = {
  restaurants: RestaurantView[];
};

type MenuItemsQueryData = {
  menuItems: MenuItemView[];
};

const COUNTRY_FLAGS: Record<string, string> = {
  INDIA: '🇮🇳',
  AMERICA: '🇺🇸',
};

export function RestaurantsPage() {
  const { user, isLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const [selectedRestaurant, setSelectedRestaurant] = useState<string | null>(null);
  const [addedItem, setAddedItem] = useState<string | null>(null);

  const { data, loading, error } = useQuery(RESTAURANTS_QUERY, { skip: !user });
  const { data: menuData, loading: menuLoading } = useQuery(MENU_ITEMS_QUERY, {
    variables: { restaurantId: selectedRestaurant },
    skip: !selectedRestaurant,
  });
  const { data: cartData } = useQuery(MY_CART_QUERY, { skip: !user });
  const [addToCart] = useMutation(ADD_TO_CART_MUTATION, {
    refetchQueries: [{ query: MY_CART_QUERY }],
  });

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, router, user]);

  if (isLoading) return <LoadingSkeleton />;
  if (!user) {
    return null;
  }

  const restaurants = (data as RestaurantsQueryData | undefined)?.restaurants ?? [];
  const menuItems = (menuData as MenuItemsQueryData | undefined)?.menuItems ?? [];
  const cartItems = (cartData as MyCartData | undefined)?.myCart?.items ?? [];
  const selectedName = restaurants.find((restaurant) => restaurant.id === selectedRestaurant)?.name;
  const selectedRestaurantCountry = restaurants.find(
    (restaurant) => restaurant.id === selectedRestaurant,
  )?.country;
  const cartCountByItem = new Map(cartItems.map((item) => [item.menuItemId, item.quantity]));

  const handleAddToCart = async (item: MenuItemView) => {
    try {
      await addToCart({ variables: { input: { menuItemId: item.id, quantity: 1 } } });
      setAddedItem(item.id);
      window.setTimeout(() => setAddedItem(null), 1500);
    } catch (err: unknown) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to add item to cart',
        variant: 'error',
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Restaurants</h1>
          <p className="text-slate-500 mt-1">Choose a restaurant and add items to your cart</p>
          <div className="mt-4 rounded-2xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm text-orange-900">
            <p className="font-medium">Role view</p>
            <p className="mt-1 text-orange-800">{describeUserScope(user.role, user.country)}</p>
          </div>
        </div>

        {loading && <LoadingSkeleton />}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error.message}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-10">
          {restaurants.map((restaurant) => (
            <button
              key={restaurant.id}
              onClick={() => setSelectedRestaurant(restaurant.id)}
              className={`text-left p-5 bg-white rounded-2xl border-2 transition-all duration-200 shadow-sm hover:shadow-md ${
                selectedRestaurant === restaurant.id
                  ? 'border-orange-500 ring-2 ring-orange-500/20 shadow-md'
                  : 'border-transparent hover:border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-slate-900 text-lg leading-tight">
                  {restaurant.name}
                </h3>
                <span className="text-2xl ml-2">{COUNTRY_FLAGS[restaurant.country] ?? '🌍'}</span>
              </div>
              <span
                className={`inline-block mt-3 text-xs font-medium px-2.5 py-1 rounded-full ${
                  restaurant.country === 'INDIA'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-blue-50 text-blue-700'
                }`}
              >
                {restaurant.country}
              </span>
            </button>
          ))}
        </div>

        {selectedRestaurant && (
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-8 w-1 bg-orange-500 rounded-full" />
              <h2 className="text-xl font-bold text-slate-900">Menu — {selectedName}</h2>
            </div>

            {menuLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-2xl p-5 animate-pulse h-28" />
                ))}
              </div>
            )}

            {!menuLoading && menuItems.length === 0 && (
              <p className="text-slate-500 text-sm">No menu items available.</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {menuItems.map((item) => {
                const currentCount = cartCountByItem.get(item.id) ?? 0;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow flex justify-between items-start gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="font-semibold text-slate-900">{item.name}</h4>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                            currentCount > 0
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          In cart: {currentCount}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                      <p className="text-orange-600 font-bold text-lg mt-2">
                        {formatCurrency(item.price, selectedRestaurantCountry)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleAddToCart(item)}
                      className={`shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                        addedItem === item.id
                          ? 'bg-green-100 text-green-700'
                          : 'bg-orange-600 text-white hover:bg-orange-700 active:scale-95 shadow-sm'
                      }`}
                    >
                      {addedItem === item.id
                        ? '✓ Added'
                        : currentCount > 0
                          ? 'Add More'
                          : 'Add to Cart'}
                    </button>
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

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="h-8 w-48 bg-slate-200 rounded-lg animate-pulse mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-5 h-28 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
