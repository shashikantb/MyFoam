"use client";

import { createContext, ReactNode, useContext, useMemo, useState } from "react";

type CartItem = {
  productId: number;
  name: string;
  price: number;
  discountPercent?: number | null;
  quantity: number;
};

type CartContextValue = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clear: () => void;
  totalItems: number;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      addItem: (item, quantity = 1) => {
        setItems((current) => {
          const existing = current.find((c) => c.productId === item.productId);
          if (existing) {
            return current.map((c) =>
              c.productId === item.productId
                ? { ...c, quantity: c.quantity + quantity }
                : c
            );
          }
          return [...current, { ...item, quantity }];
        });
      },
      updateQuantity: (productId, quantity) => {
        setItems((current) =>
          current
            .map((c) =>
              c.productId === productId ? { ...c, quantity } : c
            )
            .filter((c) => c.quantity > 0)
        );
      },
      removeItem: (productId) => {
        setItems((current) =>
          current.filter((c) => c.productId !== productId)
        );
      },
      clear: () => {
        setItems([]);
      },
      totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    [items]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}

