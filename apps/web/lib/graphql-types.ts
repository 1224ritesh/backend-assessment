export type Country = 'INDIA' | 'AMERICA';

export type CartItemData = {
  id: string;
  menuItemId: string;
  menuItemName: string;
  menuItemPrice: number;
  quantity: number;
};

export type MyCartData = {
  myCart?: {
    id: string;
    userId: string;
    total: number;
    country: Country | null;
    items: CartItemData[];
  };
};

export type SharedCartsData = {
  sharedCarts: Array<{
    id: string;
    userId: string;
    userName?: string;
    total: number;
    country: Country | null;
    items: CartItemData[];
  }>;
};
