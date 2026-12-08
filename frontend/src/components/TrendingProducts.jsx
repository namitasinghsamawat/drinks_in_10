import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import api from "../services/api";

function TrendingProducts() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    api.get("/products")
      .then((res) => {
        const list = res.data.products || res.data || [];
        setProducts(Array.isArray(list) ? list.slice(0, 4) : []);
      })
      .catch((err) => {
        console.error("Error fetching trending products:", err);
      });
  }, []);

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

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard
            key={product._id || product.id}
            product={product}
          />
        ))}
      </div>
    </section>
  );
}

export default TrendingProducts;