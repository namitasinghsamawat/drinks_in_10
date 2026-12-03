import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function SellerRegister() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        shopName: "",
        licenseNumber: "",
        address: "",
        password: "",
    });
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            await api.post("/seller/register", formData);
            navigate("/seller/login");
        } catch (err) {
            setError(err.response?.data?.message || "Seller registration failed.");
        }
    };

    const inputClass =
        "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4 py-10">
            <div className="w-full max-w-md bg-card text-card-foreground border border-border rounded-2xl shadow-lg p-8">
                <h1 className="font-heading text-3xl font-semibold text-center mb-2">
                    Become a Seller
                </h1>
                <p className="text-muted-foreground text-center mb-6 text-sm">
                    Register your store on Amber Barrel
                </p>

                {error && (
                    <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-md mb-4 text-center">
                        {error}
                    </p>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Owner Name" className={inputClass} required />
                    <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Email" className={inputClass} required />
                    <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="10-digit Phone" className={inputClass} required />
                    <input type="text" name="shopName" value={formData.shopName} onChange={handleChange} placeholder="Shop Name" className={inputClass} required />
                    <input type="text" name="licenseNumber" value={formData.licenseNumber} onChange={handleChange} placeholder="License Number (e.g. LIC-12345)" className={inputClass} required />
                    <input type="text" name="address" value={formData.address} onChange={handleChange} placeholder="Shop Address" className={inputClass} required />
                    <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Password (8+ chars, upper, lower, number)" className={inputClass} required />

                    <button type="submit" className="w-full rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
                        Register Store
                    </button>
                </form>

                <p className="text-center text-sm text-muted-foreground mt-6">
                    Already a seller?{" "}
                    <Link to="/seller/login" className="text-primary font-semibold hover:underline">
                        Seller Login
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default SellerRegister;