import { useEffect, useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Package, Clock, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthContext from "../context/AuthContext";
import api from "../services/api";

function Orders() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.token) {
      setLoading(false);
      return;
    }

    api.get("/order/my-orders")
      .then((res) => {
        setOrders(res.data.orders || []);
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Failed to load orders.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user]);

  const handleCancelOrder = async (orderId) => {
    try {
      const res = await api.put(`/order/${orderId}/cancel`);
      setOrders((prev) =>
        prev.map((order) =>
          order._id === orderId ? { ...order, status: res.data.order?.status || "cancelled" } : order
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel order.");
    }
  };

  if (!user?.token) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <Package className="w-12 h-12 text-primary/60 mb-4" />
        <h2 className="text-2xl font-semibold mb-2">Sign in to view your orders</h2>
        <p className="text-muted-foreground mb-6">Track your orders and view past purchases.</p>
        <Button asChild className="rounded-full px-8">
          <Link to="/login">Login</Link>
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6 py-12 min-h-screen text-center text-muted-foreground">
        Loading your orders...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 py-12 min-h-screen">
      <div className="flex items-center gap-3 mb-8">
        <Package className="w-8 h-8 text-primary" />
        <h1 className="text-3xl font-bold tracking-tight">Your Orders</h1>
      </div>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-xl mb-6">
          {error}
        </p>
      )}

      <div className="space-y-6">
        {orders.map((order) => {
          const canCancel = ["pending", "confirmed"].includes(order.status);
          const placedDate = order.createdAt
            ? new Date(order.createdAt).toLocaleDateString("en-IN", {
              year: "numeric",
              month: "short",
              day: "2-digit",
            })
            : "Recent";

          return (
            <div key={order._id} className="bg-card border border-border/50 rounded-2xl overflow-hidden shadow-sm transition-all hover:shadow-md">
              {/* Order Header */}
              <div className="bg-muted/30 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50">
                <div className="grid grid-cols-2 sm:flex sm:gap-8 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Order Placed</p>
                    <p className="text-sm font-medium">{placedDate}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total</p>
                    <p className="text-sm font-medium">₹{order.totalAmount}</p>
                  </div>
                  {order.seller?.shopName && (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Shop</p>
                      <p className="text-sm font-medium">{order.seller.shopName}</p>
                    </div>
                  )}
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Order #</p>
                    <p className="text-sm font-medium">{order._id}</p>
                  </div>
                </div>

                {canCancel && (
                  <Button
                    variant="outline"
                    onClick={() => handleCancelOrder(order._id)}
                    className="rounded-full shadow-none whitespace-nowrap text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
                  >
                    Cancel Order
                  </Button>
                )}
              </div>

              {/* Order Body */}
              <div className="p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-6">
                  {order.status === "delivered" ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  ) : order.status === "cancelled" ? (
                    <XCircle className="w-5 h-5 text-destructive" />
                  ) : (
                    <Clock className="w-5 h-5 text-orange-500" />
                  )}
                  <h3 className="font-semibold text-lg capitalize">{order.status}</h3>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 mb-6">
                  <section className="rounded-xl bg-muted/20 p-4">
                    <h4 className="font-medium mb-2">Delivery address</h4>

                    {order.deliveryAddress ? (
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p>{order.deliveryAddress.recipientName}</p>
                        <p>{order.deliveryAddress.phone}</p>
                        <p>{order.deliveryAddress.addressLine}</p>
                        <p>
                          {[
                            order.deliveryAddress.city,
                            order.deliveryAddress.state,
                            order.deliveryAddress.postalCode,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No delivery address saved for this order.
                      </p>
                    )}
                  </section>

                  <section className="rounded-xl bg-muted/20 p-4">
                    <h4 className="font-medium mb-2">Payment</h4>
                    <p className="text-sm text-muted-foreground">
                      Method:{" "}
                      {order.paymentMethod === "cod"
                        ? "Cash on delivery"
                        : order.paymentMethod || "Not recorded"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Status: {order.paymentStatus || "Not recorded"}
                    </p>
                  </section>
                </div>
                <div className="space-y-4">
                  {order.items.map((item, idx) => (
                    <div key={item._id || idx} className="flex items-center gap-4">
                      <div className="w-16 h-16 bg-muted/20 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden p-1">
                        {item.product?.image ? (
                          <img src={item.product.image} alt={item.product.name} className="w-full h-full object-contain" />
                        ) : (
                          <Package className="w-6 h-6 text-muted-foreground/50" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{item.product?.name || "Product"}</p>
                        <p className="text-sm text-muted-foreground">
                          Qty: {item.quantity} · ₹{item.price}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        onClick={() => navigate("/products")}
                        className="rounded-full px-4 text-primary hover:text-primary hover:bg-primary/5"
                      >
                        Buy Again
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {orders.length === 0 && (
          <div className="text-center py-20">
            <h2 className="text-xl font-medium mb-2">No orders found</h2>
            <p className="text-muted-foreground mb-6">You haven't placed any orders yet.</p>
            <Button asChild className="rounded-full px-8">
              <Link to="/products">Start Shopping</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Orders;
