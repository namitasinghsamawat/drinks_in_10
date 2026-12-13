import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import api from "../services/api";
import { useLocation } from "../context/locationContext";

function TrendingProducts() {
  const [products, setProducts] = useState([]);
  const { pincode } = useLocation();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (!pincode) {
      setProducts([]);
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setLoading(true);

    api.get(`/products?pincode=${encodeURIComponent(pincode)}`)
      .then((res) => {
        if (!cancelled) {
          const list = res.data.products || [];
          setProducts(Array.isArray(list) ? list.slice(0, 4) : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Error fetching trending products:", err);
          setProducts([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pincode]);

  return (
    <section className="px-[8%] py-20">
      <div className="mb-10 flex items-end justify-between gap-6">
        <div>
          <p className="mb-2 text-xs font-bold tracking-[2px] text-primary">
            CUSTOMER FAVOURITES
          </p>

          <h2 className="font-heading text-4xl font-semibold text-foreground">
            Trending right now
          </h2>
        </div>

        <p className="max-w-sm text-sm leading-6 text-muted-foreground">
          Discover bottles customers are loving right now.
        </p>
      </div>

      {!pincode ? (
        <p className="text-sm text-muted-foreground">
          Select your delivery pincode to see available products.
        </p>
      ) : loading ? (
        <p className="text-sm text-muted-foreground">Loading products...</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product._id || product.id}
              product={product}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default TrendingProducts;