import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthContext from "../context/AuthContext";
import CartContext from "../context/CartContext";
import { ShoppingCart, ChevronDown, X } from "lucide-react";
import "./Navbar.css";
import { useLocation } from "../context/locationContext";

function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const { cart } = useContext(CartContext);
  const navigate = useNavigate();

  const { pincode, selectPincode } = useLocation();
  const [pincodeInput, setPincodeInput] = useState(pincode);
  const [locationError, setLocationError] = useState("");
  const [isLocationOpen, setIsLocationOpen] = useState(false);

  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleSavePincode = (event) => {
    event.preventDefault();

    if (!selectPincode(pincodeInput)) {
      setLocationError("Enter a valid 6-digit pincode.");
      return;
    }

    setLocationError("");
    setIsLocationOpen(false);
  };

  return (
    <>
      <nav className="navbar">
        <div className="flex items-center gap-2 sm:gap-4 lg:gap-8">
          <div className="logo">
            <Link to="/">Amber Barrel</Link>
          </div>

          {/* Location Selector */}
          <button
            onClick={() => setIsLocationOpen(true)}
            className=" flex flex-col items-start hover:bg-muted/40 p-2 rounded-lg transition-colors border border-transparent hover:border-border/50 shrink-0"
          >
            <span className="hidden sm:block text-[10px] font-bold tracking-wider uppercase text-muted-foreground">Deliver to</span>
            <div className="flex items-center gap-1 text-sm font-semibold text-foreground">
              <span className="truncate max-w-[70px] sm:max-w-[150px]">{pincode || "Select pincode"}</span>
              <ChevronDown className="w-4 h-4 text-primary" />
            </div>
          </button>
        </div>

        <div className="nav-links hidden lg:flex">
          <Link to="/">Home</Link>
          <Link to="/products">Shop</Link>
          <Link to="/orders">Orders</Link>
          {user?.role === "seller" && <Link to="/seller/dashboard">Dashboard</Link>}
          {user?.role === "admin" && <Link to="/admin">Admin</Link>}
        </div>

        <div className="nav-actions">
          <Link to="/cart" className="cart-link relative flex items-center gap-1">
            <ShoppingCart className="w-5 h-5" />
            <span className="hidden sm:inline">Cart</span>
            {cartItemCount > 0 && (
              <span className="absolute -top-2 -right-3 bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-sm">
                {cartItemCount}
              </span>
            )}
          </Link>

          {user ? (
            <button onClick={handleLogout} className="login-btn">
              Logout
            </button>
          ) : (
            <Link to="/login" className="login-btn">
              Login
            </Link>
          )}
        </div>
      </nav>

      {/* Location Modal */}
      {isLocationOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">

            <div className="p-4 border-b border-border/60 flex items-center justify-between bg-muted/10">
              <h2 className="font-semibold text-lg">Select Delivery Location</h2>
              <button
                onClick={() => setIsLocationOpen(false)}
                className="p-1 hover:bg-black/5 rounded-full transition-colors text-muted-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePincode} className="p-4 space-y-3">
              <label htmlFor="delivery-pincode" className="text-sm font-medium">
                Enter your 6-digit delivery pincode
              </label>

              <input
                id="delivery-pincode"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincodeInput}
                onChange={(event) => {
                  setPincodeInput(event.target.value);
                  setLocationError("");
                }}
                placeholder="Example: 110001"
                className="w-full h-11 px-3 rounded-lg border border-border bg-white text-sm"
              />

              {locationError && (
                <p className="text-sm text-destructive">{locationError}</p>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground"
              >
                Use this pincode
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default Navbar;
