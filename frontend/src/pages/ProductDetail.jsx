import { useEffect, useState, useContext } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import CartContext from "../context/CartContext";
import api from "../services/api";
import { useLocation } from "../context/locationContext";

function ProductDetail() {
    const { id } = useParams();
    const { cart, addToCart, updateQuantity } = useContext(CartContext);
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const { pincode } = useLocation();

    useEffect(() => {
        let cancelled = false;

        if (!pincode) {
            setProduct(null);
            setLoading(false);
            return () => {
                cancelled = true;
            };
        }

        setLoading(true);
        setError("");

        api.get(`/products/${id}?pincode=${encodeURIComponent(pincode)}`)
            .then((res) => {
                if (!cancelled) setProduct(res.data);
            })
            .catch((err) => {
                if (!cancelled) {
                    setProduct(null);
                    setError(err.response?.data?.message || "Product not found.");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [id, pincode]);

    if (!pincode) {
        return (
            <div className="max-w-5xl mx-auto p-6 py-20 text-center text-muted-foreground">
                Select your delivery pincode in the navbar to view this product.
            </div>
        );
    }

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto p-6 py-20 text-center text-muted-foreground">
                Loading product...
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="max-w-5xl mx-auto p-6 py-20 text-center">
                <p className="text-destructive mb-4">{error || "Product not found."}</p>
                <Button asChild variant="outline" className="rounded-full">
                    <Link to="/products">Back to Products</Link>
                </Button>
            </div>
        );
    }

    const productId = product._id || product.id;
    const cartItem = cart.find((item) => (item._id || item.id) === productId);

    return (
        <div className="max-w-5xl mx-auto p-6 py-10 min-h-screen">
            <Link
                to="/products"
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8"
            >
                <ArrowLeft className="w-4 h-4" />
                Back to Products
            </Link>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 bg-card border border-border/50 rounded-3xl p-8 shadow-sm">
                <div className="h-80 md:h-96 bg-muted/15 rounded-2xl flex items-center justify-center p-8">
                    {product.image ? (
                        <img
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-contain"
                        />
                    ) : (
                        <ShoppingBag className="w-16 h-16 text-muted-foreground/40" />
                    )}
                </div>

                <div className="flex flex-col justify-center">
                    <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-2">
                        {product.category} · {product.brand}
                    </p>
                    <h1 className="text-3xl font-bold tracking-tight mb-2">{product.name}</h1>
                    <p className="text-muted-foreground mb-6">{product.volume}</p>

                    <p className="text-3xl font-bold mb-4">₹{product.price}</p>
                    <p className="text-sm text-muted-foreground mb-8">
                        {product.stock > 0 ? `In Stock (${product.stock} available)` : "Out of Stock"}
                    </p>

                    {cartItem ? (
                        <div className="flex items-center bg-primary text-primary-foreground rounded-full h-11 w-36 justify-between px-4 shadow-sm">
                            <button
                                onClick={() => updateQuantity(productId, -1)}
                                className="w-8 h-8 flex items-center justify-center text-lg font-bold hover:bg-black/10 rounded-full"
                            >
                                -
                            </button>
                            <span className="font-bold">{cartItem.quantity}</span>
                            <button
                                onClick={() => updateQuantity(productId, 1)}
                                className="w-8 h-8 flex items-center justify-center text-lg font-bold hover:bg-black/10 rounded-full"
                            >
                                +
                            </button>
                        </div>
                    ) : (
                        <Button
                            size="lg"
                            className="rounded-full w-full sm:w-56"
                            disabled={product.stock === 0}
                            onClick={() => addToCart(product)}
                        >
                            {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ProductDetail;