export function describeUserScope(role: string, country: string | null) {
  if (role === 'ADMIN') {
    return 'You can view restaurants and orders across both countries.';
  }

  if (country) {
    return `Your access is limited to ${country} data only.`;
  }

  return 'Your access is limited by your assigned role.';
}

export function describeCheckoutAbility(role: string) {
  if (role === 'ADMIN') {
    return 'You can build carts, place orders, cancel placed orders, and manage payment methods for all users.';
  }

  if (role === 'MANAGER') {
    return 'You can build carts, place orders with your assigned payment methods, and cancel placed orders in your country.';
  }

  return 'You can build a cart and review your own orders, but checkout and cancellation are disabled for Members.';
}

export function describeOrdersAbility(role: string) {
  if (role === 'ADMIN') {
    return 'You can review all orders and cancel any placed order.';
  }

  if (role === 'MANAGER') {
    return 'You can review and cancel placed orders within your country.';
  }

  return 'You can review only your own orders. Members cannot cancel orders.';
}
