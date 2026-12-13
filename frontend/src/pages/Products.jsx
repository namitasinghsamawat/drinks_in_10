import ProductFilters from "../components/ProductFilters";
import ProductCard from "../components/ProductCard";
import { useEffect, useState } from "react";
import api from "../services/api";
import { useLocation } from "../context/locationContext";

function Products() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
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
      .then((response) => {
        if (!cancelled) {
          setProducts(response.data.products || []);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error("Error fetching products:", error);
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

  const filteredProducts = Array.isArray(products) ? products.filter((product) => {
    const matchesSearch = product.name?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  }) : [];
  if (!pincode) {
    return (
      <main className="min-h-screen bg-muted/20 p-8 text-center">
        Select your delivery pincode in the navbar to see available products.
      </main>
    );
  }
  return (
    <main className="min-h-screen bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 py-6">
        <ProductFilters
          search={search}
          setSearch={setSearch}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
        />
        {loading ? (
          <div className="py-20 text-center text-muted-foreground">
            Loading products...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product._id || product.id}
                  product={product}
                />
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="py-20 text-center text-muted-foreground">
                No products found for this pincode.
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

export default Products;