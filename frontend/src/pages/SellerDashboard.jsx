import { useEffect, useState, useContext } from "react";
import { Link } from "react-router-dom";
import { Package, Plus, Pencil, Trash2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthContext from "../context/AuthContext";
import api from "../services/api";

const EMPTY_FORM = {
    name: "",
    price: "",
    stock: "",
    category: "",
    brand: "",
    volume: "",
    image: "",
};

const NEXT_STATUSES = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
};

function SellerDashboard() {
    const { user } = useContext(AuthContext);
    const [tab, setTab] = useState("products");
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [deliveryPincodes, setDeliveryPincodes] = useState("");
    const [savingPincodes, setSavingPincodes] = useState(false);
    const [pincodeMessage, setPincodeMessage] = useState("");
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        setError("");
        try {
            const [prodRes, ordRes, pincodeRes] = await Promise.all([
                api.get("/products/my-products"),
                api.get("/seller/orders"),
                api.get("/seller/delivery-pincodes"),
            ]);
            setProducts(prodRes.data.products || []);
            setOrders(ordRes.data.orders || []);
            setDeliveryPincodes((pincodeRes.data.deliveryPincodes || []).join(", "));
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load dashboard data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user?.role === "seller") {
            fetchData();
        } else {
            setLoading(false);
        }
    }, [user]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmitProduct = async (e) => {
        e.preventDefault();
        setError("");
        const payload = {
            ...formData,
            price: Number(formData.price),
            stock: Number(formData.stock),
        };

        try {
            if (editingId) {
                const res = await api.post(`/products/${editingId}`, payload);
                setProducts((prev) =>
                    prev.map((p) => (p._id === editingId ? res.data : p))
                );
            } else {
                const res = await api.post("/products/add-product", payload);
                setProducts((prev) => [res.data.product, ...prev]);
            }
            setFormData(EMPTY_FORM);
            setEditingId(null);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data ||
                "Failed to save product."
            );
        }
    };

    const handleEditClick = (product) => {
        setEditingId(product._id);
        setFormData({
            name: product.name || "",
            price: product.price ?? "",
            stock: product.stock ?? "",
            category: product.category || "",
            brand: product.brand || "",
            volume: product.volume || "",
            image: product.image || "",
        });
    };

    const handleDeleteProduct = async (id) => {
        setError("");
        try {
            await api.delete(`/products/${id}`);
            setProducts((prev) => prev.filter((p) => p._id !== id));
        } catch (err) {
            setError(err.response?.data?.message || "Failed to delete product.");
        }
    };

    const handleUpdateOrderStatus = async (orderId, status) => {
        setError("");
        try {
            const res = await api.put(`/seller/orders/${orderId}/status`, { status });
            setOrders((prev) =>
                prev.map((o) =>
                    o._id === orderId ? { ...o, status: res.data.order.status } : o
                )
            );
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update order status.");
        }
    };
    const handleSaveDeliveryPincodes = async (event) => {
        event.preventDefault();
        setError("");
        setPincodeMessage("");

        const pincodes = deliveryPincodes
            .split(",")
            .map((pincode) => pincode.trim())
            .filter(Boolean);

        setSavingPincodes(true);

        try {
            const res = await api.put("/seller/delivery-pincodes", {
                deliveryPincodes: pincodes,
            });

            setDeliveryPincodes(
                (res.data.deliveryPincodes || []).join(", ")
            );
            setPincodeMessage("Delivery pincodes saved.");
        } catch (err) {
            setError(
                err.response?.data?.message || "Could not save delivery pincodes."
            );
        } finally {
            setSavingPincodes(false);
        }
    };

    if (!user || user.role !== "seller") {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
                <ShoppingBag className="w-12 h-12 text-primary/60 mb-4" />
                <h2 className="text-2xl font-semibold mb-2">Seller Access Only</h2>
                <p className="text-muted-foreground mb-6">
                    Sign in with an approved seller account to manage your store.
                </p>
                <Button asChild className="rounded-full px-8">
                    <Link to="/seller/login">Seller Login</Link>
                </Button>
            </div>
        );
    }

    return (

        <div className="max-w-6xl mx-auto p-6 py-10 min-h-screen">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Seller Dashboard</h1>
                    <p className="text-muted-foreground text-sm">
                        Manage your inventory and incoming orders
                    </p>
                </div>

                <div className="flex gap-2">
                    <Button
                        variant={tab === "products" ? "default" : "outline"}
                        onClick={() => setTab("products")}
                        className="rounded-full"
                    >
                        Products ({products.length})
                    </Button>
                    <Button
                        variant={tab === "orders" ? "default" : "outline"}
                        onClick={() => setTab("orders")}
                        className="rounded-full"
                    >
                        Orders ({orders.length})
                    </Button>
                </div>
            </div>

            {error && (
                <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-xl mb-6">
                    {String(error)}
                </p>
            )}

            {!loading && (
                <form
                    onSubmit={handleSaveDeliveryPincodes}
                    className="bg-card border border-border/50 rounded-2xl p-6 mb-6 space-y-3 shadow-sm"
                >
                    <h2 className="text-lg font-semibold">Delivery coverage</h2>
                    <p className="text-sm text-muted-foreground">
                        Enter the six-digit pincodes you deliver to, separated by commas.
                    </p>

                    <input
                        value={deliveryPincodes}
                        onChange={(event) => setDeliveryPincodes(event.target.value)}
                        placeholder="Example: 110001, 110002"
                        aria-label="Delivery pincodes"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    />

                    <Button type="submit" disabled={savingPincodes} className="rounded-full">
                        {savingPincodes ? "Saving..." : "Save delivery coverage"}
                    </Button>

                    {pincodeMessage && (
                        <p className="text-sm text-green-600">{pincodeMessage}</p>
                    )}
                </form>
            )}

            {loading ? (
                <p className="text-center text-muted-foreground py-20">Loading...</p>
            ) : tab === "products" ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <form
                        onSubmit={handleSubmitProduct}
                        className="bg-card border border-border/50 rounded-2xl p-6 h-fit space-y-3 shadow-sm"
                    >
                        <h2 className="text-lg font-semibold flex items-center gap-2 mb-2">
                            <Plus className="w-4 h-4" />
                            {editingId ? "Edit Product" : "Add Product"}
                        </h2>
                        <input name="name" value={formData.name} onChange={handleChange} placeholder="Product Name" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required />
                        <div className="grid grid-cols-2 gap-3">
                            <input type="number" name="price" value={formData.price} onChange={handleChange} placeholder="Price (₹)" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required />
                            <input type="number" name="stock" value={formData.stock} onChange={handleChange} placeholder="Stock" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required />
                        </div>
                        <input name="category" value={formData.category} onChange={handleChange} placeholder="Category (e.g. Whiskey)" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required />
                        <input name="brand" value={formData.brand} onChange={handleChange} placeholder="Brand" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required />
                        <input name="volume" value={formData.volume} onChange={handleChange} placeholder="Volume (e.g. 750ml)" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required />
                        <input name="image" value={formData.image} onChange={handleChange} placeholder="Image URL (optional)" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" />

                        <div className="flex gap-2 pt-2">
                            <Button type="submit" className="flex-1 rounded-full">
                                {editingId ? "Update Product" : "Add Product"}
                            </Button>
                            {editingId && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setEditingId(null);
                                        setFormData(EMPTY_FORM);
                                    }}
                                    className="rounded-full"
                                >
                                    Cancel
                                </Button>
                            )}
                        </div>
                    </form>

                    {/* Products List */}
                    <div className="lg:col-span-2 space-y-3">
                        {products.map((product) => (
                            <div
                                key={product._id}
                                className="flex items-center justify-between p-4 bg-card border border-border/50 rounded-2xl shadow-sm gap-4"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs text-muted-foreground uppercase">
                                        {product.category} · {product.brand}
                                    </p>
                                    <h3 className="font-semibold truncate">{product.name}</h3>
                                    <p className="text-sm text-muted-foreground">
                                        ₹{product.price} · {product.volume} · Stock: {product.stock}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="icon" onClick={() => handleEditClick(product)}>
                                        <Pencil className="w-4 h-4" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="text-destructive hover:bg-destructive/10"
                                        onClick={() => handleDeleteProduct(product._id)}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                        {products.length === 0 && (
                            <p className="text-center text-muted-foreground py-12">
                                No products yet. Add your first product!
                            </p>
                        )}
                    </div>
                </div>
            ) : (
                /* Orders Tab */
                <div className="space-y-4">
                    {orders.map((order) => {
                        const nextOptions = NEXT_STATUSES[order.status] || [];
                        return (
                            <div
                                key={order._id}
                                className="bg-card border border-border/50 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                            >
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <Package className="w-4 h-4 text-primary" />
                                        <span className="font-semibold">Order #{order._id}</span>
                                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary capitalize font-medium">
                                            {order.status}
                                        </span>
                                    </div>
                                    <p className="text-sm text-muted-foreground mb-2">
                                        Total: ₹{order.totalAmount}
                                    </p>
                                    <div className="text-xs text-muted-foreground space-y-0.5">
                                        {order.items.map((item, idx) => (
                                            <p key={item._id || idx}>
                                                {item.product?.name || "Product"} × {item.quantity} (₹{item.price})
                                            </p>
                                        ))}
                                    </div>
                                </div>

                                {nextOptions.length > 0 && (
                                    <div className="flex gap-2 flex-wrap">
                                        {nextOptions.map((nextStatus) => (
                                            <Button
                                                key={nextStatus}
                                                size="sm"
                                                variant={nextStatus === "cancelled" ? "outline" : "default"}
                                                className={
                                                    nextStatus === "cancelled"
                                                        ? "rounded-full capitalize text-destructive border-destructive/30"
                                                        : "rounded-full capitalize"
                                                }
                                                onClick={() => handleUpdateOrderStatus(order._id, nextStatus)}
                                            >
                                                Mark {nextStatus}
                                            </Button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    {orders.length === 0 && (
                        <p className="text-center text-muted-foreground py-12">
                            No orders for your products yet.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

export default SellerDashboard;
