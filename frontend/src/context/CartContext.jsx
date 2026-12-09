import { createContext, useState, useEffect, useContext, useRef } from "react";
import AuthContext from "./AuthContext";
import api from "../services/api";

const CartContext = createContext();

function readGuestCart() {
  try {
    const saved = localStorage.getItem("guestCart") || localStorage.getItem("cart");
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { user } = useContext(AuthContext);
  const cartMode = useRef("guest");

  const [cart, setCart] = useState(readGuestCart);

  const isCustomer = user?.token && user.role === "customer";
  const getId = (item) => item._id || item.id;

  const formatBackendCart = (items = []) =>
    items
      .filter((item) => item.product)
      .map((item) => ({ ...item.product, quantity: item.quantity }));

  useEffect(() => {
    if (cartMode.current === "guest" && !user?.token) {
      localStorage.setItem("guestCart", JSON.stringify(cart));
    }
  }, [cart, user]);

  useEffect(() => {
    if (!isCustomer) {
      sessionStorage.removeItem("mergeCart");
      if (cartMode.current === "account") {
        cartMode.current = "guest";
        localStorage.removeItem("guestCart");
        localStorage.removeItem("cart");
        setCart([]);
      }
      return;
    }

    cartMode.current = "account";
    const shouldMerge = sessionStorage.getItem("mergeCart") === "1";
    sessionStorage.removeItem("mergeCart");

    let cancelled = false;

    const loadCart = async () => {
      try {
        if (shouldMerge) {
          const guestItems = readGuestCart();
          for (const item of guestItems) {
            const productId = item._id || item.id;
            const quantity = Number(item.quantity) || 1;
            if (!productId) continue;
            try {
              await api.post("/cart/add", { productId, quantity });
            } catch (err) {
              console.error("Could not merge cart item:", err);
            }
          }
          localStorage.removeItem("guestCart");
          localStorage.removeItem("cart");
        }

        const res = await api.get("/cart");
        if (!cancelled) {
          setCart(formatBackendCart(res.data.cart?.items));
        }
      } catch (err) {
        if (!cancelled && err.response?.status === 404) {
          setCart([]);
        } else if (!cancelled) {
          console.error("Error fetching cart:", err);
        }
      }
    };

    loadCart();

    return () => {
      cancelled = true;
    };
  }, [isCustomer]);

  const addToCart = async (product) => {
    const productId = getId(product);

    if (isCustomer) {
      try {
        await api.post("/cart/add", { productId, quantity: 1 });
        const res = await api.get("/cart");
        setCart(formatBackendCart(res.data.cart?.items));
      } catch (err) {
        console.error("Error adding to cart:", err);
      }
      return;
    }

    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => getId(item) === productId);
      if (existingItem) {
        return prevCart.map((item) =>
          getId(item) === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = async (productId) => {
    if (isCustomer) {
      try {
        await api.delete("/cart/remove", { data: { productId } });
        setCart((prevCart) => prevCart.filter((item) => getId(item) !== productId));
      } catch (err) {
        console.error("Error removing from cart:", err);
      }
      return;
    }

    setCart((prevCart) => prevCart.filter((item) => getId(item) !== productId));
  };

  const updateQuantity = async (productId, amount) => {
    const currentItem = cart.find((item) => getId(item) === productId);
    if (!currentItem) return;

    const newQuantity = Math.max(1, currentItem.quantity + amount);

    if (isCustomer) {
      try {
        await api.put("/cart/update", { productId, quantity: newQuantity });
        setCart((prevCart) =>
          prevCart.map((item) =>
            getId(item) === productId ? { ...item, quantity: newQuantity } : item
          )
        );
      } catch (err) {
        console.error("Error updating cart:", err);
      }
      return;
    }

    setCart((prevCart) =>
      prevCart.map((item) =>
        getId(item) === productId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const clearCart = async () => {
    if (isCustomer) {
      await api.delete("/cart");
    } else {
      localStorage.removeItem("guestCart");
      localStorage.removeItem("cart");
    }
    setCart([]);
  };

  const cartTotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export default CartContext;
