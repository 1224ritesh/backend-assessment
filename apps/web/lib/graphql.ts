import { gql } from '@apollo/client';

export const RESTAURANTS_QUERY = gql`
  query Restaurants {
    restaurants {
      id
      name
      country
    }
  }
`;

export const MENU_ITEMS_QUERY = gql`
  query MenuItems($restaurantId: ID!) {
    menuItems(restaurantId: $restaurantId) {
      id
      name
      description
      price
      restaurantId
    }
  }
`;

export const MY_CART_QUERY = gql`
  query MyCart {
    myCart {
      id
      userId
      country
      items {
        id
        menuItemId
        menuItemName
        menuItemPrice
        quantity
      }
      total
    }
  }
`;

export const ADD_TO_CART_MUTATION = gql`
  mutation AddToCart($input: AddToCartInput!) {
    addToCart(input: $input) {
      id
      items {
        id
        menuItemId
        menuItemName
        menuItemPrice
        quantity
      }
      total
    }
  }
`;

export const UPDATE_CART_ITEM_MUTATION = gql`
  mutation UpdateCartItem($input: UpdateCartItemInput!) {
    updateCartItem(input: $input) {
      id
      items {
        id
        menuItemId
        menuItemName
        menuItemPrice
        quantity
      }
      total
    }
  }
`;

export const CLEAR_CART_MUTATION = gql`
  mutation ClearCart {
    clearCart {
      id
      items {
        id
      }
      total
    }
  }
`;

export const ORDERS_QUERY = gql`
  query Orders {
    orders {
      id
      user {
        id
        name
        email
        role
        country
      }
      userId
      status
      totalAmount
      paymentMethodId
      country
      createdAt
      items {
        id
        menuItemId
        menuItemName
        quantity
        price
      }
    }
  }
`;

export const PLACE_ORDER_MUTATION = gql`
  mutation PlaceOrder($input: PlaceOrderInput!) {
    placeOrder(input: $input) {
      id
      user {
        id
        name
        email
        role
        country
      }
      status
      totalAmount
      createdAt
    }
  }
`;

export const CANCEL_ORDER_MUTATION = gql`
  mutation CancelOrder($orderId: ID!) {
    cancelOrder(orderId: $orderId) {
      id
      status
    }
  }
`;

export const ALL_USERS_QUERY = gql`
  query AllUsers {
    allUsers {
      id
      email
      name
      role
      country
    }
  }
`;

export const MY_PAYMENT_METHODS_QUERY = gql`
  query MyPaymentMethods {
    myPaymentMethods {
      id
      userId
      type
      last4
    }
  }
`;

export const ALL_PAYMENT_METHODS_QUERY = gql`
  query AllPaymentMethods {
    allPaymentMethods {
      id
      userId
      type
      last4
    }
  }
`;

export const CREATE_PAYMENT_METHOD_MUTATION = gql`
  mutation CreatePaymentMethod($input: CreatePaymentMethodInput!) {
    createPaymentMethod(input: $input) {
      id
      userId
      type
      last4
    }
  }
`;

export const DELETE_PAYMENT_METHOD_MUTATION = gql`
  mutation DeletePaymentMethod($id: ID!) {
    deletePaymentMethod(id: $id)
  }
`;

export const SHARED_CARTS_QUERY = gql`
  query SharedCarts {
    sharedCarts {
      id
      userId
      userName
      country
      items {
        id
        menuItemId
        menuItemName
        menuItemPrice
        quantity
      }
      total
    }
  }
`;
