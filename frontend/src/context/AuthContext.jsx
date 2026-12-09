import { createContext, useState, useEffect } from "react";
const AuthContext = createContext();

function parseToken(token) {
    try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        if (payload.exp && payload.exp * 1000 < Date.now()) {
            return null;
        }
        return { token, id: payload.id, role: payload.role };
    } catch {
        return null;
    }
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);

    // Check if token exists on load
    useEffect(() => {
        const token = localStorage.getItem("token");
        if (token) {
            const parsed = parseToken(token);
            if (parsed) {
                setUser(parsed);
            } else {
                localStorage.removeItem("token");
            }
        }
    }, []);

    const login = (token) => {
        localStorage.setItem("token", token);
        sessionStorage.setItem("mergeCart", "1");
        setUser(parseToken(token));
    };
    const logout = () => {
        localStorage.removeItem("token");
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthContext;