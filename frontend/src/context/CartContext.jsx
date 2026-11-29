import { createContext, useState, useEffect, useContext } from "react";
import AuthContext from "./AuthContext";
import api from "../services/api";

const CartContext = createContext();

export function CartProvider({ children }) {
  const { user } = useContext(AuthContext);

  const [cart, setCart] = useState(() => {
    const savedCart = localStorage.getItem("cart");
    return savedCart ? JSON.parse(savedCart) : [];
  });

  const getId = (item) => item._id || item.id;

  const formatBackendCart = (items = []) =>
    items
      .filter((item) => item.product)
      .map((item) => ({ ...item.product, quantity: item.quantity }));

  useEffect(() => {
    if (!user?.token) {
      localStorage.setItem("cart", JSON.stringify(cart));
    }
  }, [cart, user]);

  useEffect(() => {
    if (!user?.token) return;

    api.get("/cart")
      .then((res) => {
        setCart(formatBackendCart(res.data.cart?.items));
      })
      .catch((err) => {
        if (err.response?.status === 404) {
          setCart([]);
        } else {
          console.error("Error fetching cart:", err);
        }
      });
  }, [user]);

  const addToCart = async (product) => {
    const productId = getId(product);

    if (user?.token) {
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
    if (user?.token) {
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

    if (user?.token) {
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

  const clearCart = () => {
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
