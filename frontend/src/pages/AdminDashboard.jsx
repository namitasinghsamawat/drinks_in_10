import { useEffect, useState, useContext } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, CheckCircle2, XCircle, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthContext from "../context/AuthContext";
import api from "../services/api";

function AdminDashboard() {
    const { user } = useContext(AuthContext);
    const [sellers, setSellers] = useState([]);
    const [reasons, setReasons] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (user?.role !== "admin") {
            setLoading(false);
            return;
        }

        api.get("/admin/sellers/pending")
            .then((res) => {
                setSellers(res.data.sellers || []);
            })
            .catch((err) => {
                setError(err.response?.data?.message || "Failed to load pending sellers.");
            })
            .finally(() => {
                setLoading(false);
            });
    }, [user]);

    const handleApprove = async (id) => {
        setError("");
        try {
            await api.put(`/admin/sellers/${id}/approve`);
            setSellers((prev) => prev.filter((s) => s._id !== id));
        } catch (err) {
            setError(err.response?.data?.message || "Failed to approve seller.");
        }
    };

    const handleReject = async (id) => {
        const reason = (reasons[id] || "").trim();
        if (!reason) {
            setError("Please enter a rejection reason before rejecting.");
            return;
        }

        setError("");
        try {
            await api.put(`/admin/sellers/${id}/reject`, { reason });
            setSellers((prev) => prev.filter((s) => s._id !== id));
        } catch (err) {
            setError(err.response?.data?.message || "Failed to reject seller.");
        }
    };

    if (!user || user.role !== "admin") {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
                <ShieldCheck className="w-12 h-12 text-primary/60 mb-4" />
                <h2 className="text-2xl font-semibold mb-2">Admin Access Only</h2>
                <p className="text-muted-foreground mb-6">
                    Sign in with an admin account to review seller applications.
                </p>
                <Button asChild className="rounded-full px-8">
                    <Link to="/seller/login">Admin / Seller Login</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto p-6 py-10 min-h-screen">
            <div className="flex items-center gap-3 mb-8">
                <ShieldCheck className="w-8 h-8 text-primary" />
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
                    <p className="text-muted-foreground text-sm">
                        Review pending seller registrations ({sellers.length})
                    </p>
                </div>
            </div>

            {error && (
                <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-xl mb-6">
                    {error}
                </p>
            )}

            {loading ? (
                <p className="text-center text-muted-foreground py-20">Loading...</p>
            ) : sellers.length === 0 ? (
                <div className="text-center py-20 bg-card border border-border/50 rounded-2xl">
                    <Store className="w-10 h-10 text-muted-foreground/50 mx-auto mb-3" />
                    <h2 className="text-xl font-medium mb-1">No pending sellers</h2>
                    <p className="text-muted-foreground text-sm">
                        All seller applications have been reviewed.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {sellers.map((seller) => (
                        <div
                            key={seller._id}
                            className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
                        >
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <Store className="w-4 h-4 text-primary" />
                                    <h3 className="font-semibold text-lg">{seller.shopName}</h3>
                                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-orange-500/10 text-orange-600 font-medium capitalize">
                                        {seller.status}
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Owner: <span className="text-foreground font-medium">{seller.name}</span> · {seller.email} · {seller.phone}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    License: <span className="text-foreground font-medium">{seller.licenseNumber}</span> · Address: {seller.address}
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                <input
                                    type="text"
                                    placeholder="Rejection reason..."
                                    value={reasons[seller._id] || ""}
                                    onChange={(e) =>
                                        setReasons((prev) => ({ ...prev, [seller._id]: e.target.value }))
                                    }
                                    className="flex h-9 rounded-full border border-input bg-background px-4 text-sm"
                                />
                                <Button
                                    onClick={() => handleApprove(seller._id)}
                                    className="rounded-full gap-1.5"
                                >
                                    <CheckCircle2 className="w-4 h-4" />
                                    Approve
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => handleReject(seller._id)}
                                    className="rounded-full gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
                                >
                                    <XCircle className="w-4 h-4" />
                                    Reject
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AdminDashboard;