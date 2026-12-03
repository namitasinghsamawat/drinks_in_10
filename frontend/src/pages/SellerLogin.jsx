import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthContext from "../context/AuthContext";
import api from "../services/api";

function SellerLogin() {
    const navigate = useNavigate();
    const { login } = useContext(AuthContext);
    const [formData, setFormData] = useState({ email: "", password: "" });
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            const { data } = await api.post("/seller/login", formData);
            login(data.token);
            const payload = JSON.parse(atob(data.token.split(".")[1]));
            navigate(payload.role === "admin" ? "/admin" : "/seller/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Login failed. Please try again.");
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4">
            <div className="w-full max-w-md bg-card text-card-foreground border border-border rounded-2xl shadow-lg p-8">
                <h1 className="font-heading text-3xl font-semibold text-center mb-2">
                    Seller Portal
                </h1>
                <p className="text-muted-foreground text-center mb-6 text-sm">
                    Sign in to manage your store
                </p>

                {error && (
                    <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-md mb-4 text-center">
                        {error}
                    </p>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="Seller / Admin Email"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        required
                    />
                    <input
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Password"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        required
                    />
                    <button type="submit" className="w-full rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
                        Login as Seller
                    </button>
                </form>

                <p className="text-center text-sm text-muted-foreground mt-6">
                    Want to sell on Amber Barrel?{" "}
                    <Link to="/seller/register" className="text-primary font-semibold hover:underline">
                        Register Store
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default SellerLogin;